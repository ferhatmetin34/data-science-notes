## Why this topic exists

The easiest way to store an application's data is to write everything into one big table: a veterinary clinic can record each visit on a single row with the date, the pet's name, the owner's name and phone, the vet's name and the medications given. That table works in the first week. A few months later the same owner's phone appears on thirty rows; when the owner changes number, one row is missed and the clinic starts keeping two different numbers for the same person. There is nowhere to record a new vet who has not seen anyone yet. When the last visit is deleted, a medication's price disappears with it.

**Relational modeling** is the work of splitting data into tables so that these problems cannot happen in the first place. It keeps every fact in one place, connects tables through **keys**, and lets the database protect those connections. The second half is about operations that run at the same time: what does the database do if two receptionists sell the last dose of a vaccine at the same moment, or two vets leave the on-call rota together? The concepts of **transaction**, **ACID** and **isolation level** answer that.

This page does not go into SQL syntax. The aim is to understand why we split a table, which fact goes where, how the database handles operations that arrive at the same time, and which relational database tool to choose when. The query language is on the [SQL](#sql) page, the difference between analytical and transactional workloads on the [OLTP vs OLAP](#oltp-olap) page, non-relational databases on the [NoSQL](#nosql) page, and the star schema built for analysis on the [Dimensional modeling](#boyutsal-model) page.

## Basic concepts: table, row, column, schema

The relational model is an idea proposed by Edgar F. Codd in 1970: data is kept in tables made of rows and columns, and tables are linked through shared values. The model's mathematical name is **relation**; in everyday use it is called a **table**.

- **Table (relation):** A list of things of the same kind. In the clinic, owners are one table and pets another.
- **Row (tuple, record):** A single thing in the table: one owner, one pet, one visit.
- **Column (attribute):** A property every row carries: the owner's name, their phone.
- **Domain and data type:** The set of values a column may take. A phone is text, a visit date is a date, a medication price is a number above zero.
- **Schema:** All the tables, columns, types and links between tables. The database knows the schema before any data is written; this is called **schema-on-write** and is one of the most important differences from the schema-on-read approach in the NoSQL world.

In the relational model the order of rows carries no meaning, and every row must be identifiable by its own values. That second rule leads us to keys.

**In short:** The relational model keeps data in tables, each table describes one kind of thing, and the schema is defined before data is written.

## Keys: identifying a row and linking tables

A **key** is a column, or group of columns, used to tell one row apart from the others or to point to a row in another table. Two owners in the clinic may both be called Ayşe Kaya, so the name cannot be a key. A number given to each owner (`owner_id`) can.

| Key type | What it means | Clinic example |
|---|---|---|
| **Candidate key** | Any group of columns that identifies a row on its own and contains no unnecessary column | `owner_id` for owners; the phone too if everyone's is different |
| **Primary key (PK)** | The main identity chosen among the candidate keys; cannot be empty or repeat | `owner_id` |
| **Natural key** | A value that already exists in the real world | The pet's microchip number, a national ID number |
| **Surrogate key** | A meaningless value invented only to identify (a sequence number, a UUID) | `pet_id = 4` |
| **Composite key** | A key formed by several columns together | (`visit_id`, `med_id`) for a prescription line |
| **Foreign key (FK)** | A column pointing to another table's primary key | `owner_id` in the pet table |

The real job of a foreign key is **referential integrity**: if the pet table says `owner_id = 7`, an owner number 7 must exist in the owner table. The database checks this itself; it refuses to add a pet for a non-existent owner or to delete an owner who still has pets (or, depending on the rule defined, deletes the pets too or empties the link). The check could be done in application code, but a check in the database applies at once to every application, every bulk load and every manual fix.

The choice between natural and surrogate keys is a frequent debate in practice. A natural key is meaningful and needs no extra column, but it can change in the real world (phone, e-mail), is sometimes missing (a bird without a microchip) and can be long. A surrogate key never changes and is short, but it does not protect the business rule on its own: to stop the same microchip number being entered twice, that column needs its own **unique constraint**. The common practice is to make the surrogate key the primary key and protect the natural key with a unique constraint.

**In short:** The primary key is the row's identity, a foreign key points to another table's identity, and the database guarantees those links do not break. Making a surrogate key the PK and keeping the natural key unique combines the good sides of both.

## Relationship types and the ER diagram

The type of link between two tables is called **cardinality**. There are three basic types:

- **One-to-one (1:1):** Each A has at most one B. A vet has one licence record. These can usually share a table; keeping them apart is mostly about security or rarely filled columns.
- **One-to-many (1:N):** One A can have many Bs, each B belongs to one A. An owner has several pets, each pet has one owner. The foreign key goes on the "many" side, the pet table.
- **Many-to-many (N:M):** Several medications are given in one visit, and one medication is used in many visits. N:M cannot be built directly in the relational model; a **junction table** (here `VISIT_MED`) whose every row describes one pairing is placed in between, turning N:M into two 1:N links.

The standard way to draw these links is the **ER diagram** (entity-relationship diagram). In the notation Peter Chen proposed in 1976, entities are drawn as rectangles and relationships as diamonds; software tools today mostly use the **crow's foot** notation below.

```mermaid
erDiagram
    OWNER ||--o{ PET : "owns"
    PET ||--o{ VISIT : "is seen in"
    VET ||--o{ VISIT : "examines"
    VISIT ||--o{ VISIT_MED : "includes"
    MEDICATION ||--o{ VISIT_MED : "is prescribed"
    OWNER {
        int owner_id PK
        string name
        string phone
    }
    PET {
        int pet_id PK
        string name
        string species
        int owner_id FK
    }
    VET {
        int vet_id PK
        string name
        string room
    }
    VISIT {
        string visit_id PK
        date visit_date
        int pet_id FK
        int vet_id FK
    }
    MEDICATION {
        int med_id PK
        string name
        int price
    }
    VISIT_MED {
        string visit_id PK
        int med_id PK
    }
```

**How to read the chart:** Each box is a table, listing its columns, their types, and which column is a primary key (PK) or foreign key (FK). The marks at the ends of the lines say how many rows can match: a double vertical bar (`||`) means "exactly one", a ring with a crow's foot (`o{`) means "zero or more". `OWNER ||--o{ PET` reads: every pet has exactly one owner, an owner can have zero or more pets. `VISIT_MED` has two PKs; this means the two columns together form a composite key, which stops the same medication being added to the same visit twice.

The ring (o) shows **optionality**, whether the link is required. A new vet who has not examined anyone can be registered, because seen from `VET` the number of visits can be zero. This small mark also explains why the insert anomaly we will see below does not occur in this design.

**In short:** In a 1:N link the foreign key goes to the "many" side; an N:M link is split into two 1:N links with a junction table. An ER diagram lets you see and discuss these decisions before writing any code.

## Normalization: keeping every fact in one place

**Normalization** is the step-by-step splitting of a table into smaller tables to remove repeated information. Each step has a name: first, second and third normal form (1NF, 2NF, 3NF) and those beyond. The aim is not to save space but to prevent **anomalies**: when a fact is kept in several places, one copy can be updated while another is forgotten.

### Starting point: one table and three anomalies

Let the clinic's first table look like this (5 visits):

| visit_id | date | pet | species | owner | phone | vet | room | medications |
|---|---|---|---|---|---|---|---|---|
| V1 | 02.03 | Pamuk | cat | Ayşe Kaya | 0532-111 | Dr. Demir | Room 1 | Antibiotic, Vitamin |
| V2 | 05.03 | Karabaş | dog | Mehmet Öz | 0533-222 | Dr. Arslan | Room 2 | Rabies vaccine |
| V3 | 09.03 | Pamuk | cat | Ayşe Kaya | 0532-111 | Dr. Arslan | Room 2 | Vitamin |
| V4 | 12.03 | Zeytin | cat | Ayşe Kaya | 0532-111 | Dr. Demir | Room 1 | Antibiotic, Painkiller |
| V5 | 15.03 | Boncuk | budgie | Elif Can | 0535-333 | Dr. Demir | Room 1 | Vitamin |

Medication prices are Antibiotic 180, Vitamin 90, Rabies vaccine 250 and Painkiller 120 TL. This table has three kinds of problem:

- **Update anomaly:** Ayşe Kaya's phone is written on three rows. When the number changes, all three must be updated; if one is missed, the database holds two numbers for the same person and no one can tell which is right.
- **Insert anomaly:** There is no row in which to record Dr. Yıldız, who just joined the clinic and has not examined anyone yet, together with her room, because every row is a visit.
- **Delete anomaly:** If V2 is deleted, the fact that the clinic sells the rabies vaccine for 250 TL is deleted too (the medication appears only in that visit).

The common cause of all three anomalies is that one table describes several kinds of thing (visit, pet, owner, vet, medication) at once.

### Functional dependency

One concept is enough to define the normal forms. If the value of one column is fully determined by the value of another, there is a **functional dependency** between them:

$$X \rightarrow Y$$

**Terms:**
- $X$: the determining (determinant) column or columns. In the example, `owner`.
- $Y$: the determined column or columns. In the example, `phone`.
- $\rightarrow$: means "each value of $X$ corresponds to a single value of $Y$". Two rows with the same $X$ value must have the same $Y$ value.

Our table has the dependencies `medication → price`, `visit_id → date`, `pet → owner`, `owner → phone` and `vet → room`; it does not have `visit_id → medication`, because several medications can be given in one visit. Dependencies come from what the data means; they are not guessed from the values in the table. We do not set this rule because every owner in a five-row sample happens to have one phone; we set it because the clinic keeps a single contact number per owner. The code in the Python section checks these dependencies row by row.

**In short:** $X \rightarrow Y$ means "if I know $X$, I know $Y$". Normalization makes every dependency live in a table whose determinant is a key.

### 1NF, 2NF, 3NF step by step

The table below shows what changes at each step, why, and what results. The numbers were computed with the code in the Python section.

| Step | Rule (plain words) | What is broken in this example? | What is done? | Result |
|---|---|---|---|---|
| Flat | (no rule) | The `medications` cell holds a comma-separated list | – | 1 table, 5 rows; Ayşe's phone in 3 cells |
| **1NF** | Each cell holds a single value, no repeating groups, rows are identified by a key | The list cell | Unpack the list into rows; the key is now (`visit_id`, `medication`) | 1 table, 7 rows; Ayşe's phone in 5 cells, the Vitamin price in 3 cells |
| **2NF** | 1NF + no column depends on only part of the key (no partial dependency) | `price` depends only on `medication`; `date`/`pet`/`owner` depend only on `visit_id` | Move medications and visits into separate tables | VISIT, MEDICATION, VISIT_MED; price in 1 cell |
| **3NF** | 2NF + no non-key column depends on another non-key column (no transitive dependency) | The chain `visit_id → pet → owner → phone`, the chain `visit_id → vet → room` | Move owners, pets and vets into separate tables | 6 tables; phone in 1 cell |

At the end of 3NF the tables are (rows × columns): OWNER 3 × 2, PET 4 × 3, VET 2 × 2, MEDICATION 4 × 2, VISIT 5 × 4, VISIT_MED 7 × 2. That is exactly the ER diagram above. All three anomalies are gone: the phone sits on one row, Dr. Yıldız can be added to the VET table without a visit, and when V2 is deleted the rabies vaccine's price stays in the MEDICATION table.

```mermaid
flowchart LR
    A["Flat table<br/>list cells"] -->|"one value per cell"| B["1NF<br/>key: visit_id + medication"]
    B -->|"split columns that depend<br/>on part of the key"| C["2NF<br/>VISIT, MEDICATION,<br/>VISIT_MED"]
    C -->|"split columns that depend<br/>on a non-key column"| D["3NF<br/>OWNER, PET, VET,<br/>VISIT, MEDICATION,<br/>VISIT_MED"]
```

There is a classic way to remember the process: in 3NF every non-key column depends on "the key, the whole key, and nothing but the key". "The key" matches 1NF, "the whole key" 2NF, "nothing but the key" 3NF.

### Beyond 3NF: BCNF, 4NF and 5NF

**BCNF** (Boyce–Codd normal form) is a slightly stricter version of 3NF: the left side of every functional dependency must be a candidate key. The difference from 3NF only shows up in the rare cases where several candidate keys overlap. For example, if every vet works in a single specialty and every pet sees a single vet per specialty, there are dependencies (`pet`, `specialty`) → `vet` and `vet` → `specialty`; the left side of the second is not a key. This table is in 3NF but not in BCNF; splitting it loses the ability to check the (`pet`, `specialty`) rule within one table. That is why most designs stop at 3NF in practice.

**4NF** deals with two independent multi-valued facts (a pet's allergies and its vaccination schedule, say) being cross-multiplied in one table, and **5NF** with cases where three or more tables give the right information only together. Real projects rarely meet these, but the rule "do not keep two independent lists in the same table" is worth remembering.

**In short:** 1NF makes cells single-valued, 2NF splits off columns that depend on part of the key, 3NF columns that depend on a non-key column. For most transactional databases the target is 3NF.

### When the scale grows: cell count and update cost

In the small example the difference is a few cells. What happens when the clinic grows? Take 200 owners, 2 pets per owner, 3 visits per pet and 2 medications per visit (400 pets, 1,200 visits, 2,400 prescription lines; 8 vets, 40 medications):

| Design | Cells stored | Rows updated when one owner's phone changes |
|---|---|---|
| Flat | 12,000 | 6 |
| 1NF | 24,000 | 12 |
| 2NF | 14,520 | 6 |
| 3NF | 11,944 | 1 |

This table shows two things. First, 1NF is the most "expensive" moment of normalization: unpacking the list copies everything once per medication and the cell count doubles. The flat table's low cell count is an illusion; those cells hold lists, so searching inside them, totalling sales for one medication or checking a price is hard. Second, in 3NF updating a fact is a single row regardless of scale. In the simulation you can raise pets per owner and visits per pet to see how the number of updates in 1NF grows multiplicatively.

## Denormalization: repeating on purpose

Normalization has a cost: reading information means joining the tables back together (**join**). The question "how much did Ayşe Kaya pay for her visits in March" joins five tables in 3NF. For a screen that asks this thousands of times a second, or a report that scans millions of rows, that join can be expensive.

**Denormalization** means keeping a fact in several places on purpose to speed up reading. What separates it from an unnormalized design is that it is a decision, and that keeping the copies up to date is designed too. Its common forms are:

- **Precomputed fields:** Keeping the total amount in the visit table so the prescription lines are not summed every time.
- **Historical copy:** Writing the medication's price on that day into the invoice. This is not really an anomaly, because the price on the invoice means "the amount paid that day" and must not change when the price changes. Two values that look the same can mean different things.
- **Analytical tables:** A star schema or a single wide table (One Big Table) in the data warehouse. These tables are usually rebuilt once a day, so keeping the repetition current is easy; details on the [Dimensional modeling](#boyutsal-model) page.
- **Materialized views and caches:** The database or the application storing the joined result and refreshing it at intervals.

Every denormalization asks the same question: how and how often will the copy be updated, and what happens if it is not? A column holding the total amount produces wrong reports if it is not updated in the same transaction when a medication is added to the prescription.

**In short:** Normalize first, then denormalize on purpose where you have measured slowness, and build the mechanism that keeps the copy current. 3NF is common in transactional systems and denormalized tables in analytical ones.

## Transactions and ACID

A **transaction** treats operations that must happen together in the database as a single whole. At the end of a visit three things happen together: the visit fee (600 TL) is charged to the patient's account, the vaccine used is taken out of stock, and an invoice line is created. It is unacceptable for half of these to happen: if the vaccine leaves stock but no invoice is issued, money is lost; if the invoice is issued but stock is not reduced, the stock count is wrong.

Relational databases give transactions four guarantees, with the initials **ACID**:

| Letter | What it means | Clinic example | How the database provides it |
|---|---|---|---|
| **Atomicity** | A transaction happens entirely or not at all | If the server crashes after the stock is reduced, the fee and invoice count as not written and the stock comes back | Half-finished work is undone (rollback); changes are recorded in advance for this |
| **Consistency** | A transaction moves the database from one valid state to another | Stock cannot go negative, an invoice cannot point to a non-existent visit | Constraints: primary key, foreign key, unique, check (`stock >= 0`) |
| **Isolation** | Transactions running at the same time do not see each other's half-finished work and do not break each other | Two receptionists cannot both sell the last dose | Locks or multiple versions (MVCC); the isolation level sets how strict |
| **Durability** | A committed change is not lost even in a power cut | If "payment received" was shown, the payment is recorded | Write-ahead log (WAL): the change is first written to a log on disk, and commit is confirmed only once the log reaches the disk |

The **write-ahead log (WAL)** is the common basis of atomicity and durability. Before the database changes a page, it writes a record such as "I will turn this row into this value" to a sequential log file. On restart after a crash the log is read: transactions with a commit record are reapplied (redo), those without are undone (undo). Because sequential writing is much faster than updating random pages, WAL also helps performance. Most replication also works by shipping this log to other servers.

The consistency letter differs from the others. Atomicity, isolation and durability are the database's own guarantees; consistency belongs partly to the application. The database can check `stock >= 0`, but defining a business rule spread over several rows, such as "at least one vet must stay on call", is usually the application's job. Martin Kleppmann therefore says the C was put into ACID "to make the acronym work". Below we will see how this rule can break when isolation is set too loosely.

**In short:** A transaction makes work that must happen together into one whole. Atomicity and durability come from the WAL, consistency from constraints, isolation from locks or MVCC.

## Isolation levels: transactions running at the same time

Full isolation means transactions behave as if they ran one after another, each starting when the previous one ended; this is called **serializable**. Providing it means waiting and aborting, so databases also offer looser levels, and most run at a loose level by default. How loose a level is is measured by which **anomalies** it allows.

### Anomalies

- **Dirty read:** A transaction reads a value another transaction has not yet committed. If the writer is then rolled back, the reader has decided on a value that never existed.
- **Non-repeatable read:** A transaction reads the same row twice and sees two different values because another transaction changed and committed that row in between.
- **Phantom:** A transaction counts the rows matching a condition ("appointments on 15 March"), another transaction inserts a new row matching that condition in between, and the second count differs. The difference from a non-repeatable read is that what changes is not an existing row but the set of rows matching the condition.
- **Lost update:** Two transactions read the same value, both compute a new value from what they read and write it; the second writer overwrites the first one's change.
- **Write skew:** Two transactions read the same facts, decide a rule holds, then write to different rows. Each one alone keeps the rule; together they break it. Because the rows differ there is no write conflict, which makes it the hardest anomaly to catch.

### Lost update step by step

The rabies vaccine stock is 10 doses. Two receptionists each sell one dose at the same time, and the application works by "read the stock, write one less".

| Step | T1 (reception 1) | T2 (reception 2) | Committed stock |
|---|---|---|---|
| 1 | reads stock → 10 | | 10 |
| 2 | | reads stock → 10 | 10 |
| 3 | writes 10 − 1 = 9 | | 10 |
| 4 | commit | | 9 |
| 5 | | writes 10 − 1 = 9 | 9 |
| 6 | | commit | **9 (should be 8)** |

```mermaid
sequenceDiagram
    participant T1 as T1 reception 1
    participant DB as Database (stock)
    participant T2 as T2 reception 2
    T1->>DB: read
    DB-->>T1: 10
    T2->>DB: read
    DB-->>T2: 10
    T1->>DB: write 9, commit
    T2->>DB: write 9, commit
    Note over DB: two sales, stock fell by only 1
```

At read committed this table happens exactly as shown: the 10 that T2 read is a committed value, so no rule was broken, yet the result is wrong. Repeatable read (snapshot isolation, in PostgreSQL's form) notices at step 5 that T2 is trying to overwrite a row that another transaction changed and committed after T2 read it, and aborts T2 with a **serialization failure**. The application reruns T2, which reads 9 and writes 8.

### Write skew step by step

The clinic's rule: at least one vet must stay on call at night. Dr. Demir and Dr. Arslan are on call (both 1). Both press "leave on-call" at the same time; the application first checks the number on call and allows leaving if it is two or more.

| Step | T1 (Dr. Demir) | T2 (Dr. Arslan) | Committed state |
|---|---|---|---|
| 1–2 | reads Demir 1, Arslan 1 → total 2 | | Demir 1, Arslan 1 |
| 3–4 | | reads Demir 1, Arslan 1 → total 2 | Demir 1, Arslan 1 |
| 5 | writes Demir = 0 | | Demir 1, Arslan 1 |
| 6 | commit | | Demir 0, Arslan 1 |
| 7 | | writes Arslan = 0 | Demir 0, Arslan 1 |
| 8 | | commit | **Demir 0, Arslan 0 (no one on call)** |

T1 wrote only to Demir's row and T2 only to Arslan's; since no one wrote to the same row, snapshot isolation sees no conflict here and accepts both commits. The serializable level notices that a row T2 read (Demir's) was changed by T1 while T2 was running, and aborts T2. The same problem shows up when an appointment slot is given out twice, a username is taken by two people, or a card limit is exceeded.

### Levels and the anomalies they allow

The table below is the result of the simulation and the Python code running the four scenarios at four levels. The model follows PostgreSQL's behaviour.

| Scenario | read uncommitted | read committed | repeatable read | serializable |
|---|---|---|---|---|
| dirty read | anomaly | prevented | prevented | prevented |
| non-repeatable read | anomaly | anomaly | prevented | prevented |
| lost update | anomaly (stock 9) | anomaly (stock 9) | T2 aborted | T2 aborted |
| write skew | anomaly (on call 0) | anomaly (on call 0) | anomaly (on call 0) | T2 aborted |

**How to read the table:** Moving right, the level gets stricter and allows fewer anomalies. "T2 aborted" is not a bug but the protection itself: instead of producing a wrong result, the database stops one of the transactions and expects the application to retry it. An application using repeatable read or serializable must therefore catch serialization failures and retry. In PostgreSQL read uncommitted actually behaves like read committed; the column is kept separate to show the behaviour the standard allows at that level.

### How the guarantees are provided: locking and MVCC

Databases have two basic ways to provide isolation.

**Locking**, in particular **two-phase locking (2PL)**, relies on a transaction placing shared locks on the rows it reads and exclusive locks on the rows it writes, and not releasing them until commit. Writers make readers wait, and readers make writers wait. It gives a serializable result naturally, but waiting grows, and if two transactions wait for each other's locks a **deadlock** forms; the database notices and aborts one of them.

**MVCC (multi-version concurrency control)** keeps several versions of each row. Each transaction reads a picture (**snapshot**) of the data committed when it started; writers create new versions. As a result readers do not block writers and writers do not block readers. Snapshot isolation catches lost updates (the second transaction writing to the same row is aborted) but not write skew. Since 9.1, PostgreSQL uses **Serializable Snapshot Isolation (SSI)** at the serializable level: on top of the snapshot it tracks which transaction read which row and aborts one when it sees a dangerous read–write pattern. Old versions must be cleaned up after a while; in PostgreSQL this is done by `VACUUM`.

| | Locking (2PL) | MVCC / snapshot |
|---|---|---|
| Reads and writes | Block each other | Do not block each other |
| What happens on conflict? | Waiting, abort on deadlock | The second writer, or the transaction in a dangerous pattern, is aborted |
| Extra cost | Lock management | Storing and cleaning up old versions |
| Who uses it? | SQL Server (default read committed), older systems | PostgreSQL, Oracle, MySQL InnoDB, SQL Server snapshot options |

### Practical ways to prevent anomalies

Not every application needs to run at serializable. Common problems have lighter fixes:

- **Atomic update:** Instead of "read, compute, write", have the database make the change in a single step ("reduce the stock by one"). The database does that single step while locking the row, so no lost update occurs.
- **Locking on read:** Lock the row to be changed while reading it (explicit lock). The second transaction waits for the first one's commit and reads the current value.
- **Constraint:** Write the rule into the database. A `stock >= 0` check constraint refuses the transaction if stock would go negative; a unique constraint on an appointment slot stops the same slot being given twice and solves many cases of write skew.
- **Optimistic concurrency:** Put a version number on the row and say "write only if the version is still the one I read". If the version changed, the application retries. Common in web applications where conflicts are rare.
- **Serializable + retry:** The safest route when a rule spans many rows and the options above are not enough.

**In short:** The isolation level is a dial between speed and correctness. Read committed is the default in most databases and allows lost updates and write skew; these are prevented with atomic updates, locks, constraints or serializable.

## Relational database tools and how they differ

All relational databases use the same model and speak SQL, but they differ in licence, how they scale, default behaviour and ecosystem.

| Tool | Licence and cost | Strengths | Weaknesses | Default isolation | Typical use |
|---|---|---|---|---|---|
| **PostgreSQL** | Open source, permissive licence | Standards compliance, rich data types (JSONB, arrays, PostGIS for geographic data), extension system, true serializable via SSI | Write scale on one server is limited; at large scale VACUUM and connection management need expertise | read committed | General-purpose application database, geographic data, often the first choice for new projects |
| **MySQL / MariaDB** | Open source (MySQL also has a commercial edition); MariaDB is the community fork created when MySQL passed to Oracle | Fast and widespread for read-heavy web applications, easy replication setup, available at every hosting provider | Behind PostgreSQL in some advanced SQL features and standards compliance | repeatable read (InnoDB) | Web applications, content management systems, e-commerce |
| **Oracle Database** | Commercial, expensive licence | Maturity for large enterprise workloads, one database over several servers with RAC, comprehensive backup and security tools | Cost, vendor lock-in | read committed | Banking, telecom, enterprise resource planning (ERP) |
| **Microsoft SQL Server** | Commercial; limited free Express edition | Tight integration with Windows and the Microsoft ecosystem (Power BI, Azure), good tooling | Licence cost, Linux support relatively recent | read committed (lock based; a snapshot option can be turned on) | Internal enterprise applications, companies on Microsoft infrastructure |
| **SQLite** | Public domain | Serverless, a single file, zero setup; embedded in phones and browsers | One writer at a time; not a multi-user server database | serializable | Mobile apps, desktop apps, tests, small tools |
| **Distributed SQL** (CockroachDB, YugabyteDB, Google Spanner) | Open-source cores and commercial cloud services | Horizontal scaling across servers and regions, automatic continuation when a server is lost, ACID kept | Higher latency than a single server since every write needs agreement between servers, operational complexity | serializable (in most) | Global applications, transactional data that does not fit on one server |

All the tools in this table are **transactional** (OLTP) databases: designed to do many small reads and writes consistently. Columnar data warehouses built for analytical queries that scan and summarize millions of rows (Snowflake, BigQuery, Redshift) and query engines (Trino) also speak SQL but are built for a different workload; that distinction is on the [OLTP vs OLAP](#oltp-olap) and [Trino/Presto](#trino-mpp) pages.

A few practical questions guide the choice. If the company already has a database and a team running it, the technical differences usually matter less than that knowledge. For a new project with no clear reason otherwise, PostgreSQL is a safe start. If the data stays on a single device, SQLite is enough. If the data does not fit on one server or the application must run without interruption in several regions, distributed SQL comes into consideration; but first check how far a single server can go vertically and with read replicas, because most applications fit on one server for much longer than expected.

**In short:** PostgreSQL is the general-purpose default, MySQL the widespread tool of the web, Oracle and SQL Server the choice of enterprise ecosystems, SQLite for embedded use, and distributed SQL for transactional data that does not fit on one server.

## When the relational model, and when something else?

The relational model is the best choice when the data's structure is known in advance, when there are many links between entities, and when consistency is critical (money, stock, appointments, health records). Joins and transactions let the data be queried from different angles and the rules be protected in one place.

The reasons to look at another model are usually these: the data's structure varies a lot from record to record (each product has a different list of attributes), data is always read as a whole by one key (a user session, a shopping cart), write volume is larger than one server can handle and somewhat delayed consistency is acceptable (sensor readings, click logs), or the data consists mainly of connections (a social network, a fraud ring). Key-value, document, wide-column and graph databases for these cases are covered on the [NoSQL](#nosql) page. Search engines such as [Elasticsearch](#arama-motorlari) are used for full-text search.

This choice is often not "one or the other". Today's relational databases also support JSON columns (JSONB in PostgreSQL), so a field with a variable structure can be kept inside a relational table. Most large systems also use several databases: orders in PostgreSQL, product search in Elasticsearch, sessions in Redis. This is called **polyglot persistence**.

## Pros and cons

| | Pros | Cons |
|---|---|---|
| **Normalization (3NF)** | Every fact in one place; no update, insert or delete anomalies; the schema documents business rules | Reading needs joins; multi-table queries can be hard to write and speed up |
| **Denormalization** | Fast reads, simple reports | Responsibility for keeping copies current, risk of inconsistency, more storage |
| **Constraints (PK, FK, unique, check)** | Rules are checked the same way on every write path, bad data does not get in | Writes cost slightly more; bulk loads may need ordering or temporary disabling |
| **Strong isolation (serializable)** | Correct results without thinking about anomalies | More aborts and waiting, retry logic required |
| **Loose isolation (read committed)** | High concurrency, few aborts | The application must take separate measures against lost updates and write skew |
| **The relational model in general** | Mature tools, ACID, flexible querying, a large body of knowledge | Schema changes need planning; horizontal scaling at very high write volume is hard |

## Where do sources differ?

| Topic | One view | The other view | On this page |
|---|---|---|---|
| What does repeatable read guarantee? | The ANSI SQL standard allows phantoms at repeatable read | PostgreSQL's repeatable read is snapshot isolation and prevents phantoms too; MySQL InnoDB does not see phantoms in snapshot reads but behaves differently in locking reads | PostgreSQL behaviour taken as the basis, differences noted |
| At which level is lost update prevented? | PostgreSQL repeatable read aborts the second writer | In MySQL InnoDB repeatable read the update works on the latest committed value, and a "read, compute, write" pattern can lose updates | The simulation follows PostgreSQL; on MySQL an atomic update or a lock is recommended |
| Oracle's "serializable" level | Oracle's documentation calls this level serializable | Academic literature (Berenson et al., 1995; Kleppmann) points out that it is snapshot isolation and allows write skew | Look at the anomalies a level allows, not its name |
| The C in ACID | Textbooks (Silberschatz, Elmasri–Navathe) count consistency as a database guarantee | Kleppmann says consistency is largely an application business rule and the database can only protect the constraints defined | Both: constraints in the database, multi-row rules protected by isolation and the application |
| Target normal form | Classic texts (Date, Elmasri–Navathe) present BCNF as the ideal target | Practice-oriented sources recommend stopping at 3NF and avoiding BCNF decompositions that lose dependency preservation | 3NF as the default target, the BCNF difference shown with an example |
| Surrogate or natural key? | One camp makes a surrogate key the default in every table | The other camp argues for making a meaningful, unchanging natural key the PK when one exists, avoiding the extra column | Surrogate PK + unique constraint for the natural key recommended |

<!-- sim -->

## With Python

The code below verifies three things: the functional dependencies in the small clinic table and the decomposition into normal forms, the cell counts at large scale (testing the formula on randomly generated data), and the outcome of four concurrency scenarios at four isolation levels. The last part is a small model that imitates PostgreSQL's rules: versions of each row are kept, read committed reads the latest committed version, repeatable read the version as of the transaction's start, and serializable aborts a writing transaction if a row it read changed afterwards. Real PostgreSQL usually raises this error at write time rather than at commit; the outcome is the same.

```python
import pandas as pd
import numpy as np

# 1) Small clinic example: unnormalized (flat) visit table
flat = pd.DataFrame({
    "visit_id": ["V1", "V2", "V3", "V4", "V5"],
    "date": ["2026-03-02", "2026-03-05", "2026-03-09", "2026-03-12", "2026-03-15"],
    "pet": ["Pamuk", "Karabaş", "Pamuk", "Zeytin", "Boncuk"],
    "species": ["cat", "dog", "cat", "cat", "budgie"],
    "owner": ["Ayşe Kaya", "Mehmet Öz", "Ayşe Kaya", "Ayşe Kaya", "Elif Can"],
    "phone": ["0532-111", "0533-222", "0532-111", "0532-111", "0535-333"],
    "vet": ["Dr. Demir", "Dr. Arslan", "Dr. Arslan", "Dr. Demir", "Dr. Demir"],
    "room": ["Room 1", "Room 2", "Room 2", "Room 1", "Room 1"],
    "meds": ["Antibiotic, Vitamin", "Rabies vaccine", "Vitamin", "Antibiotic, Painkiller", "Vitamin"],
})
price = {"Antibiotic": 180, "Vitamin": 90, "Rabies vaccine": 250, "Painkiller": 120}

# 1NF: one value per cell -> the medication list is unpacked into rows
nf1 = flat.assign(med=flat["meds"].str.split(", ")).explode("med").drop(columns="meds").reset_index(drop=True)
nf1["price"] = nf1["med"].map(price)

# Functional dependency check: X -> Y holds if every value of X maps to a single value of Y
def fd(df, x, y):
    return bool((df.groupby(x)[y].nunique() <= 1).all())

print("1NF rows:", len(nf1))
for x, y in [("med", "price"), ("visit_id", "date"), ("pet", "owner"), ("owner", "phone"), ("vet", "room"), ("visit_id", "med")]:
    print(f"  {x} -> {y}:", fd(nf1, x, y))

# 3NF tables
owner = flat[["owner", "phone"]].drop_duplicates()
pet = flat[["pet", "species", "owner"]].drop_duplicates()
vet = flat[["vet", "room"]].drop_duplicates()
med = pd.DataFrame({"med": list(price), "price": list(price.values())})
visit = flat[["visit_id", "date", "pet", "vet"]]
visit_med = nf1[["visit_id", "med"]]
tables = {"owner": owner, "pet": pet, "vet": vet, "medication": med, "visit": visit, "visit_med": visit_med}
print("3NF tables (rows x columns):", {k: v.shape for k, v in tables.items()})

# Repetition counts and the update anomaly
print("Cells holding Ayşe's phone: flat:", (flat["phone"] == "0532-111").sum(),
      " 1NF:", (nf1["phone"] == "0532-111").sum(), " 3NF:", (owner["phone"] == "0532-111").sum())
print("Cells holding the Vitamin price: 1NF:", (nf1["med"] == "Vitamin").sum(), " 3NF:", (med["med"] == "Vitamin").sum())
# If one row is missed while updating the phone: two different phones for one owner
broken = nf1.copy()
idx = broken.index[broken["phone"] == "0532-111"]
broken.loc[idx[:-1], "phone"] = "0532-999"   # the last row was missed
print("After the missed row, does owner -> phone still hold?", fd(broken, "owner", "phone"))

# 2) Large scale: number of cells and how many rows one phone change touches
def cells(O, p, v, m, n_vet=8, n_med=40):
    P, V = O * p, O * p * v
    R = V * m
    return {
        "flat": (10 * V, p * v),
        "1NF": (10 * R, p * v * m),
        "2NF": (2 * R + 3 * n_med + 8 * V, p * v),
        "3NF": (2 * R + 3 * n_med + 4 * V + 4 * P + 3 * O + 3 * n_vet, 1),
    }
res = pd.DataFrame(cells(200, 2, 3, 2), index=["cells", "rows updated on phone change"]).T
print(res)

# Test the formula on randomly generated data
rng = np.random.default_rng(7)
O, p, v, m = 200, 2, 3, 2
rows = []
for o in range(O):
    for j in range(p):
        for k in range(v):
            vid = f"{o}-{j}-{k}"
            vet = f"vet{rng.integers(8)}"
            for med_id in rng.choice(40, m, replace=False):
                rows.append((vid, "d", f"pet{o}-{j}", "sp", f"own{o}", f"tel{o}", vet, "room", med_id, med_id * 10))
d = pd.DataFrame(rows, columns=["visit_id", "date", "pet", "species", "owner", "phone", "vet", "room", "med", "price"])
print("Random data: 1NF cells", d.size, "| row counts: 1NF", len(d),
      "visit", len(d[["visit_id", "date", "pet", "vet"]].drop_duplicates()),
      "pet", len(d[["pet", "species", "owner"]].drop_duplicates()),
      "owner", len(d[["owner", "phone"]].drop_duplicates()))

# 3) Isolation levels: interleaving two transactions (simple PostgreSQL-style model)
def run(steps, initial, level):
    db = {k: [(v, 0)] for k, v in initial.items()}   # versions per item: (value, commit time)
    tx = {t: {"snap": 0, "w": {}, "r": set(), "loc": {}, "state": "open", "seen": []} for t in ("T1", "T2")}
    clock = 0
    for t, op, *arg in steps:
        clock += 1
        T = tx[t]
        if T["state"] != "open":
            continue
        if T["snap"] == 0:
            T["snap"] = clock - 0.5
        if op == "read":
            k, name = arg
            if k in T["w"]:
                val = T["w"][k]
            elif level == "read uncommitted" and any(k in o["w"] for n, o in tx.items() if n != t and o["state"] == "open"):
                val = [o["w"][k] for n, o in tx.items() if n != t and o["state"] == "open" and k in o["w"]][0]
            elif level in ("read uncommitted", "read committed"):
                val = db[k][-1][0]                     # latest committed version
            else:   # snapshot: latest version committed when the transaction started
                val = [v for v, ts in db[k] if ts < T["snap"]][-1]
            T["loc"][name] = val; T["r"].add(k); T["seen"].append((name, val))
        elif op == "write":
            k, f = arg
            T["w"][k] = f(T["loc"])
        elif op == "rollback":
            T["state"] = "rolled back"
        elif op == "commit":
            conflict = level in ("repeatable read", "serializable") and any(db[k][-1][1] > T["snap"] for k in T["w"])
            if level == "serializable" and T["w"] and any(db[k][-1][1] > T["snap"] for k in T["r"]):
                conflict = True
            if conflict:
                T["state"] = "abort"
            else:
                for k, val in T["w"].items():
                    db[k].append((val, clock))
                T["state"] = "commit"
    return {k: v[-1][0] for k, v in db.items()}, {t: (o["state"], o["seen"]) for t, o in tx.items()}

scenarios = {
    "dirty read": ({"price": 250}, [("T1", "write", "price", lambda l: 300), ("T2", "read", "price", "f"), ("T1", "rollback"), ("T2", "commit")]),
    "non-repeatable read": ({"free_slots": 5}, [("T1", "read", "free_slots", "a"), ("T2", "read", "free_slots", "x"), ("T2", "write", "free_slots", lambda l: l["x"] - 1),
                             ("T2", "commit"), ("T1", "read", "free_slots", "b"), ("T1", "commit")]),
    "lost update": ({"stock": 10}, [("T1", "read", "stock", "s"), ("T2", "read", "stock", "s"), ("T1", "write", "stock", lambda l: l["s"] - 1),
                    ("T1", "commit"), ("T2", "write", "stock", lambda l: l["s"] - 1), ("T2", "commit")]),
    "write skew": ({"demir": 1, "arslan": 1}, [("T1", "read", "demir", "a"), ("T1", "read", "arslan", "b"), ("T2", "read", "demir", "a"), ("T2", "read", "arslan", "b"),
                   ("T1", "write", "demir", lambda l: 0 if l["a"] + l["b"] >= 2 else l["a"]), ("T1", "commit"),
                   ("T2", "write", "arslan", lambda l: 0 if l["a"] + l["b"] >= 2 else l["b"]), ("T2", "commit")]),
}
levels = ["read uncommitted", "read committed", "repeatable read", "serializable"]
table = {}
for name, (init, steps) in scenarios.items():
    row = {}
    for s in levels:
        final, tr = run(steps, init, s)
        if name == "dirty read":
            out = "anomaly" if tr["T2"][1][0][1] == 300 else "prevented"
        elif name == "non-repeatable read":
            o = tr["T1"][1]; out = "anomaly" if o[0][1] != o[1][1] else "prevented"
        elif name == "lost update":
            out = "anomaly (stock 9)" if final["stock"] == 9 and tr["T2"][0] == "commit" else "T2 aborted"
        else:
            out = "anomaly (on call 0)" if final["demir"] + final["arslan"] == 0 else "T2 aborted"
        row[s] = out
    table[name] = row
pd.set_option("display.width", 200); pd.set_option("display.max_columns", 10)
print(pd.DataFrame(table).T)
```

Output:

```
1NF rows: 7
  med -> price: True
  visit_id -> date: True
  pet -> owner: True
  owner -> phone: True
  vet -> room: True
  visit_id -> med: False
3NF tables (rows x columns): {'owner': (3, 2), 'pet': (4, 3), 'vet': (2, 2), 'medication': (4, 2), 'visit': (5, 4), 'visit_med': (7, 2)}
Cells holding Ayşe's phone: flat: 3  1NF: 5  3NF: 1
Cells holding the Vitamin price: 1NF: 3  3NF: 1
After the missed row, does owner -> phone still hold? False
      cells  rows updated on phone change
flat  12000                             6
1NF   24000                            12
2NF   14520                             6
3NF   11944                             1
Random data: 1NF cells 24000 | row counts: 1NF 2400 visit 1200 pet 400 owner 200
                        read uncommitted       read committed      repeatable read serializable
dirty read                       anomaly            prevented            prevented    prevented
non-repeatable read              anomaly              anomaly            prevented    prevented
lost update            anomaly (stock 9)    anomaly (stock 9)           T2 aborted   T2 aborted
write skew           anomaly (on call 0)  anomaly (on call 0)  anomaly (on call 0)   T2 aborted
```

How to read the output: the first block shows that the functional dependencies really hold in the small table (except `visit_id -> med`) and gives the sizes of the 3NF tables. The "Ayşe's phone" line confirms that the repetition rises to 3 cells in the flat table and 5 in 1NF, and falls to 1 in 3NF. For the table where the phone was missed on one row, `owner -> phone` no longer holds: that is exactly the definition of an update anomaly. The large-scale table is the source of the cell counts and update costs in the text; the row counts from the random data (2,400, 1,200, 400, 200) match the structure the formula assumes. The last table is the same as the result table in the isolation section.

## Common problems and how to fix them

| Problem | Symptom | How to fix it |
|---|---|---|
| Everything in one table | Different addresses/phones for the same customer, inconsistent reports | Write down the functional dependencies and decompose up to 3NF; when cleaning old data, decide which copy is right |
| Comma-separated list column | Queries like "pets that got this medication" done by text search, with wrong matches | Unpack the list into a junction table (1NF) |
| No foreign key defined | Pets whose owner was deleted, order lines for products that do not exist | Add an FK constraint; before adding it, find and fix orphan rows |
| A changeable natural key as PK | Changing an e-mail cascades updates through dozens of tables | Use a surrogate PK and protect the natural key with a unique constraint |
| Over-normalization | Eight tables joined for a simple screen, slow queries | Denormalize where reads are heavy, after measuring; use a materialized view or precomputed field, and design the update mechanism too |
| Counters or stock with "read, compute, write" | Stock and balances do not add up at busy times | Atomic update, lock on read, optimistic version check, or a `stock >= 0` check constraint |
| A rule spanning several rows (at least one on call, no overlapping appointments) | The rule breaks rarely and under load (write skew) | A unique or exclusion constraint, writing through a single row that gets locked, or serializable + retry |
| Errors after switching to serializable | "could not serialize access" errors, operations stopping halfway | These errors are expected behaviour; add automatic retries to the application and keep transactions short |
| Long-running transactions | Lock waits, deadlocks, old versions piling up under MVCC | Do not wait for user input or network calls inside a transaction; split bulk jobs into smaller pieces |
| Keeping time-varying facts like price in one place | Past invoices show the new price | Write the price of the day on the invoice, or keep price history with validity dates; this is a deliberate copy |

## Test yourself

<details><summary>1. A student enrolment table has the columns (student_no, course_code, student_name, course_name, grade) with key (student_no, course_code). Which normal form is it in?</summary>

It is in 1NF but not 2NF. `student_name` depends only on `student_no` and `course_name` only on `course_code`, so there are columns depending on part of the key (partial dependency). It is split in three: student (student_no, student_name), course (course_code, course_name) and enrolment (student_no, course_code, grade). The grade stays in the enrolment table because it depends on the whole key.
</details>

<details><summary>2. An order table has (order_no, customer_no, customer_city, city_shipping_fee). What breaks 3NF?</summary>

The chain `order_no → customer_no → customer_city → city_shipping_fee` is a transitive dependency: non-key columns determine other non-key columns. Customer (customer_no, city) and city (city, shipping_fee) are moved into separate tables. However, if the shipping fee the order paid is the amount at order time and must not change later, keeping it in the order table as a historical copy is correct.
</details>

<details><summary>3. Why can an N:M relationship not be built directly in the relational model, and how is it built?</summary>

Because a column holds a single value, we cannot write the keys of several medications into a visit row, or of several visits into a medication row (doing so breaks 1NF). A junction table is built whose every row is one (visit, medication) pairing; its two foreign keys together form the composite primary key, and information about the relationship (dose, quantity) is written there too.
</details>

<details><summary>4. A banking app updates the balance as "read, subtract the amount, write" and uses read committed. What can happen if two withdrawals arrive at once? Suggest two fixes.</summary>

A lost update: both transactions read the same balance and the value written by the second erases the first withdrawal; money was withdrawn twice but deducted from the balance once. Fixes: an atomic update that reduces the balance in one step (with a `balance >= 0` check constraint), locking the row on read, an optimistic check with a version number, or retrying at repeatable read/serializable.
</details>

<details><summary>5. Why does snapshot isolation prevent lost updates but not write skew?</summary>

Snapshot isolation defines a conflict as two transactions writing to the same row: the second writer is aborted. In write skew the two transactions read the same rows but write to different rows; their write sets do not overlap, so no conflict is seen. Preventing it needs a serializable level that also tracks read sets (such as PostgreSQL's SSI), locking a shared row, or expressing the rule as a constraint.
</details>

<details><summary>6. A startup is choosing a database for a new web app: users, orders, payments; product attributes vary from category to category. What would you suggest?</summary>

Orders and payments involve money and consistency, so a relational database fits; with no particular constraint, PostgreSQL is a reasonable start. The variable product attributes can be kept in PostgreSQL's JSONB column without a separate NoSQL database. As product search grows, Elasticsearch can be added, and Redis for sessions. When one server is not enough, consider read replicas and caching first, and distributed SQL only if truly needed.
</details>

<details><summary>7. Is repeating the medication price on the invoice against normalization?</summary>

No, if the value on the invoice means "the price at the time of sale". That is a different fact from the "current price" in the medication table and must not change when the price changes; the two do not share the same functional dependency. Noticing that two columns that look the same can carry different meanings is an important part of good modeling.
</details>

## Sources

- E. F. Codd, "A Relational Model of Data for Large Shared Data Banks", Communications of the ACM, 1970.
- P. P. Chen, "The Entity-Relationship Model: Toward a Unified View of Data", ACM TODS, 1976.
- R. Elmasri, S. B. Navathe, *Fundamentals of Database Systems*, chapters on normalization and the ER model.
- A. Silberschatz, H. F. Korth, S. Sudarshan, *Database System Concepts*, chapters on transactions and concurrency control.
- C. J. Date, *An Introduction to Database Systems*.
- H. Berenson et al., "A Critique of ANSI SQL Isolation Levels", SIGMOD 1995.
- M. Kleppmann, *Designing Data-Intensive Applications*, Chapter 7 (Transactions).
- PostgreSQL documentation, "Transaction Isolation"; MySQL documentation, "InnoDB Transaction Isolation Levels".
