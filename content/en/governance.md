# Data governance, security and compliance

As data grows in a company, three questions start coming up every day:

1. **Where is this data, what does it mean, who is responsible for it?** (data governance)
2. **Who can see this data, and how is it protected?** (security)
3. **Are we legally allowed to process this data?** (compliance: KVKK, GDPR)

This page answers these three questions with simple examples. The goal is not to become a lawyer; it is to know what to watch for in daily work as a data engineer or data scientist.

> **In real life:** Think of a library. It has a catalog (which book is on which shelf, what it is about), some sections only card holders can enter (security), and there are state rules for rare manuscripts (compliance). Without the catalog nobody finds a book, without cards books go missing, and if the rules are broken the library gets shut down. A data platform is that kind of library.

## 1. Data governance: making data findable and trustworthy

### Data catalog and metadata

**Metadata** means "data about data". A table itself is data; the table's name, what its columns mean, its owner, how often it is updated and whether it contains personal data are metadata.

A **data catalog** is a searchable "Google for data" where the metadata of all tables is collected. An analyst searches "customer churn" and sees:

| field | example |
|---|---|
| table | `marts.fct_churn_monthly` |
| description | For each month and customer, did they churn (1/0) |
| owner | CRM data team |
| refresh | every day at 06:00 |
| quality | 0 failed tests in the last 30 days |
| sensitivity | no PII (uses customer_token) |
| definition | "churn = no transactions for 60 days" |

The last row matters a lot. If marketing computes "churn" with 30 days and finance with 90 days, two reports show different numbers for the same month and the meeting turns into a "which number is right" argument. The place where shared definitions are written down is called a **business glossary**.

Examples of catalog tools: DataHub, OpenMetadata, Amundsen, AWS Glue Data Catalog, Unity Catalog, Google Dataplex.

### Data ownership and stewardship

Every important table should have an **owner** (the person or team responsible on the business side) and a **steward** (someone who looks after definitions and quality). A table without an owner slowly becomes a "data dump" that nobody trusts, but nobody dares to delete either.

### Lineage: the family tree of data

**Lineage** is a graph showing where a piece of data comes from, which steps it passes through and where it is used. Tools such as dbt extract it automatically from SQL code (see [dbt](#dbt)).

<!-- fig:lineagefig -->

Lineage helps in two directions:

- **Backwards (upstream):** "Why did revenue drop on the dashboard?" You trace the revenue column back and see that one of the source tables was only half loaded yesterday.
- **Forwards (downstream, impact analysis):** "If I remove the `phone` column from `crm.customers`, what breaks?" You trace forwards: 3 tables, 2 dashboards and 1 model are affected. You warn them before removing it.

**Worked example:** In the lineage, `crm.customers` feeds 4 tables, which in turn feed 6 reports and 2 models. Without lineage, finding the impact of a change means reading 40 SQL files one by one (at 5 minutes a file, about 3.3 hours). On the lineage graph the same answer takes a few clicks.

## 2. Security: who can see the data?

### Authentication and authorization

- **Authentication:** "Who are you?" User name and password, SSO, two-factor authentication.
- **Authorization:** "What can you access?" Which tables you may read and write once your identity is confirmed.

### RBAC: role-based access

Instead of granting permissions person by person, you define **roles** and add people to roles. This is called **RBAC** (Role-Based Access Control).

| role | staging | marts | PII columns | write |
|---|---|---|---|---|
| analyst | none | read | sees masked | no |
| data_engineer | read/write | read/write | sees masked | yes |
| data_scientist | read | read | sees masked | sandbox only |
| privacy_officer | read | read | sees in the clear | no |

**Worked example:** There are 60 people and 50 tables. Granting everyone access table by table means managing 60 × 50 = 3,000 separate permission records. With 4 roles, permissions become 4 × 50 = 200 records, plus 60 records linking people to roles; 260 in total. When someone changes team, you change 1 record, not 50.

The core principle is **least privilege**: give everyone enough access to do their job, and no more. "Let everyone be admin, nothing will go wrong" is the most common security hole.

Limits can also apply per row and per column:

- **Row-level security:** the İzmir regional manager only sees rows where `region = 'İzmir'`.
- **Column-level security / dynamic masking:** in the same query the analyst sees `a***@mail.com` and the privacy officer sees `ayse@mail.com`.

### Encryption

- **At rest (sitting on disk):** even if the disk is stolen, the data cannot be read. Cloud storage services usually turn this on by default; the keys live in a **KMS** (Key Management Service).
- **In transit (travelling over the network):** with TLS. Connecting to a database with `sslmode=require` stops someone listening on the network from seeing passwords and data.
- **Column-level encryption:** very sensitive columns such as a national ID are encrypted separately; someone without the key sees meaningless text even if they can access the table.

The weakest spot of encryption is the key. Writing the key into code or into Git is like locking the door and leaving the key under the doormat. Keys and passwords are kept in a **secret manager**.

### PII and masking methods

**PII** (Personally Identifiable Information) is information that identifies a person. It comes in two kinds:

- **Direct identifiers:** full name, national ID, phone number, email.
- **Quasi-identifiers:** age, postcode, gender, job. On their own they point to nobody, but combined they can. One study showed that about 87% of the US population could be singled out by postcode, date of birth and gender alone.

Methods, each with an example:

| method | what it does | example |
|---|---|---|
| masking | hides part of the value | `0532 *** ** 17` |
| hashing | one-way digest | `ayse@mail.com` → `9f2c…` |
| salted hash / HMAC | hash with a secret key | same email, but nobody without the key can match it |
| tokenization | random token, mapping kept in a separate vault | `tok_48213` |
| generalization | reduces detail | age 34 → 30–39; district → city |
| suppression | removes a column or a rare row | a group containing only 1 person is dropped |
| noise / differential privacy | adds controlled noise to numbers | see [Differential privacy](#differential-privacy) |

The difference between **pseudonymization** and **anonymization** matters. Data using tokens or hashes can still be linked back to the person with a key; this is pseudonymization, and legally the data **is still personal data**. Anonymization breaks the link to the person in a way that cannot be undone; only then does the data fall outside KVKK and GDPR.

### k-anonymity: a worked example

A table is k-anonymous if every group of rows sharing the same quasi-identifiers holds **at least k people**. Look at this table with names removed:

| age | district | gender | spend |
|---|---|---|---|
| 34 | Kadıköy | F | 1,250 |
| 41 | Kadıköy | M | 830 |
| 33 | Çankaya | F | 975 |
| 32 | Çankaya | M | 540 |

Every row is unique: k = 1. Someone who knows "a 33-year-old woman living in Çankaya" finds her spend. Now turn age into 10-year bands, keep only the city instead of the district, and drop gender:

| age | city | spend |
|---|---|---|
| 30–39 | İstanbul | 1,250 |
| 40–49 | İstanbul | 830 |
| 30–39 | Ankara | 975 |
| 30–39 | Ankara | 540 |

The Ankara group has 2 people, but İstanbul still has one-person groups; the table is k = 1. In a bigger table the groups fill up. Try it with 10 people in the simulation below.

<!-- sim:masklab -->

The lesson from the simulation: the more privacy, the less detail for analysis. A good design keeps the detail the analysis really needs and coarsens the rest.

## 3. Compliance: KVKK and GDPR

> **In real life:** An e-commerce company asks customers for a phone number "for delivery tracking". Then it sells those numbers to a loan company for marketing. The customer gave the number for delivery, not for sale. This is exactly what the laws want to stop: using data for a purpose other than the one it was collected for.

**KVKK** (Law No. 6698 on the Protection of Personal Data) is Türkiye's personal data law. **GDPR** is the European Union's law, and it also covers Turkish companies that serve people in the EU. Their core ideas are very similar.

### Core principles

| principle | meaning | effect on the data team |
|---|---|---|
| lawfulness | there must be a legal basis (explicit consent, contract, legal obligation, legitimate interest…) | why each dataset is kept must be written down |
| purpose limitation | used for the purpose it was collected for | a phone number taken for delivery is not used to train a marketing model |
| data minimization | only as much data as needed | if the model doesn't need the national ID, don't put it in |
| accuracy | data must be correct and up to date | data quality tests |
| storage limitation | deleted or anonymized when the purpose ends | retention periods on tables and an automatic deletion job |
| security | appropriate technical and organizational measures | RBAC, encryption, logging |

### Special categories (sensitive data)

Health, biometric data, religion, ethnic origin, political opinion, sex life, trade union membership and criminal convictions count as **special categories** and fall under much stricter rules. Training a model on a health app's user data needs far more permissions and safeguards than training on an e-commerce site's basket data.

### People's rights and what they mean for the data team

| right | example request | technical counterpart |
|---|---|---|
| information / access | "What data do you hold about me?" | find all of the person's records with catalog + lineage |
| rectification | "My address is wrong" | fix it in the source system and let pipelines carry it |
| erasure (right to be forgotten) | "Delete my data" | find and delete it in the data lake, warehouse, backups and feature store |
| objection to automated decisions | "An algorithm rejected my loan" | being able to explain the model's decision (see [SHAP and LIME](#shap-lime)) |
| portability (GDPR) | "Give me my data in machine-readable form" | JSON/CSV export |

**The hard part of an erasure request:** Parquet files are immutable, so deleting one row means rewriting the file it sits in. Lakehouse formats (Delta, Iceberg) support `DELETE`, but old versions still sit on disk for time travel; those must be cleaned up too (`VACUUM`). See [Lakehouse](#lakehouse).

A practical solution is **crypto-shredding**: each customer's data is encrypted with a key of its own; when an erasure request comes in, only the key is deleted and every copy of that customer's data (backups included) becomes unreadable at once.

### Data breach notification

When data leaks:

- **GDPR:** notify the supervisory authority within **72 hours**.
- **KVKK:** notify the Board "as soon as possible"; the Board has interpreted this as **72 hours**. The affected people are notified too.

72 hours is short. To answer "which tables leaked, and who was in them?" in that time, the catalog, lineage and access logs must be ready beforehand.

### Transfers abroad

When using the cloud, the country where data is stored matters. A 2024 amendment to KVKK reworked transfers abroad: without an adequacy decision, transfers can rely on appropriate safeguards such as **standard contracts**, and the standard contract has to be notified to the Board. In practice, for the data team this means talking to the legal team before choosing a cloud region or a SaaS tool hosted abroad.

### Fines

Under GDPR, fines for the most serious breaches can reach 20 million euros or 4% of the company's worldwide annual turnover (whichever is higher). KVKK also has administrative fines, and the amounts are updated every year. But for most companies the real damage is lost trust more than the fine.

> **Note:** This section is not legal advice. Final decisions are made together with the company's legal team and data protection officer (DPO). The data team's job is to make these rules enforceable in the system.

## 4. Where do you meet this in ML and data engineering?

| situation | governance / security / compliance counterpart |
|---|---|
| adding a new feature | definition, owner and PII tag in the feature catalog |
| model training data | whose data, collected for what purpose; minimization |
| decisions such as loans or hiring | right to object to automated decisions, explainability, [Fairness](#fairness) |
| erasure request | a person removed from training data; retrain the model? (depends on policy) |
| sending a prompt to an LLM | does customer data leave the company inside the prompt? Masking |
| sharing data with analysts | k-anonymity, masked views |
| choosing a cloud | which region holds the data, is there a transfer abroad |

## 5. Problems: how to detect and fix them

**1. Same metric, different numbers.**
- *Detect:* two dashboards show different churn rates for the same month.
- *Fix:* one definition in the business glossary, computed in a single dbt model (semantic layer).
- *Example:* marketing gets 8% with a 30-day definition, finance 3% with 90 days. A shared 60-day definition was written down and both dashboards were pointed at the same table.

**2. Ownerless tables.**
- *Detect:* the owner field is empty in the catalog, the last query was a year ago.
- *Fix:* make owner a required field; move tables not queried for 90 days to an archive.
- *Example:* 400 of 1,200 tables had not been queried for 6 months; moving them to the archive also cut the storage bill.

**3. Raw PII leaking to the wrong place.**
- *Detect:* an automatic PII scan (regex patterns for email, phone, national ID) finds matches in a new table.
- *Fix:* mask in the staging layer, never carry raw PII into marts; run a PII scan in CI.
- *Example:* lineage showed that `export_partner.csv` contained raw emails; the export was pointed at the masked table.

**4. Too much access.**
- *Detect:* access logs: a user has access to 50 tables but used only 3 of them in the last 90 days.
- *Fix:* least privilege, regular access reviews, temporary access (just-in-time access).
- *Example:* an admin role given to an intern was still there 6 months later; a quarterly access review found and removed it.

**5. Passwords written into code.**
- *Detect:* key patterns such as `password=` or `AKIA…` in Git history (scanners such as gitleaks or trufflehog).
- *Fix:* use a secret manager; **revoke a leaked key immediately** (deleting it from Git history is not enough, it may already be copied).
- *Example:* a cloud key pushed to a public repo can be found by bots within minutes; the key was revoked and a new one put in the secret manager.

## 6. In Python

A secret-key hash (HMAC) for email, a PII scan and a k-anonymity check:

```python
import hmac, hashlib, re
import pandas as pd

SECRET = b"key-from-the-secret-manager"   # never hard-coded; example only

def pseudonymize(value: str) -> str:
    """Same input gives the same token; nobody without the key can reverse it."""
    return hmac.new(SECRET, value.lower().encode(), hashlib.sha256).hexdigest()[:16]

PII_PATTERNS = {
    "email": r"[\w.+-]+@[\w-]+\.[\w.]+",
    "tr_phone": r"\b0?5\d{2}[ -]?\d{3}[ -]?\d{2}[ -]?\d{2}\b",
    "tc_no": r"\b[1-9]\d{10}\b",
}

def scan_pii(df: pd.DataFrame, sample=1000):
    """Returns the share of values matching a PII pattern in each column."""
    out = {}
    for col in df.select_dtypes("object"):
        s = df[col].dropna().astype(str).head(sample)
        for name, pat in PII_PATTERNS.items():
            share = s.str.contains(pat, regex=True).mean()
            if share > 0.1:
                out[col] = (name, round(share, 2))
    return out

def k_anonymity(df, quasi_ids):
    return int(df.groupby(quasi_ids).size().min())

df = pd.DataFrame({
    "email": ["ayse@mail.com", "mehmet@mail.com", "zeynep@mail.com", "ali@mail.com"],
    "age": [34, 41, 33, 32],
    "city": ["İstanbul", "İstanbul", "Ankara", "Ankara"],
    "spend": [1250, 830, 975, 540],
})
print(scan_pii(df))                              # {'email': ('email', 1.0)}
df["customer_token"] = df["email"].map(pseudonymize)
df["age_band"] = (df["age"] // 10 * 10).astype(str) + "s"
safe = df.drop(columns=["email", "age"])
print(k_anonymity(safe, ["age_band", "city"]))   # 1: the İstanbul groups have one person each
```

On the SQL side, a masked view and a role:

```sql
CREATE VIEW marts.customers_masked AS
SELECT customer_token,
       CONCAT(LEFT(email, 1), '***@', SPLIT_PART(email, '@', 2)) AS email_masked,
       FLOOR(age / 10) * 10 AS age_band,
       city
FROM marts.customers;

CREATE ROLE analyst;
GRANT SELECT ON marts.customers_masked TO analyst;   -- no access to the raw table
```

## 7. Common mistakes

- **"I hashed it, so it's anonymous now."** A hashed email or national ID is pseudonymization; unsalted hashes can be reversed by guessing. It is still personal data.
- **"I removed the names, that's enough."** Age, district and gender together can identify a person. Check k-anonymity.
- **Leaving governance for later.** Setting up a catalog with 50 tables is easy; with 5,000 tables it is very hard.
- **Handling erasure only in the source system.** Copies in the data lake, backups, the feature store and CSVs downloaded by analysts get forgotten.
- **Copying production data into the test environment.** Test environments are usually less protected; use masked or synthetic data.
- **Writing PII into logs.** A single line like `print(request.json())` can write thousands of emails permanently into the log system.

## Test yourself

<details><summary>1. In a table, email was turned into a token with HMAC, and the key sits in a secret manager. Is this table now outside KVKK?</summary>

No. Someone with the key can match the token to the person, so this is **pseudonymization** and the data is still personal data. It lowers the risk but does not take the data out of legal scope. That needs real anonymization: the link to the person broken in a way that cannot be undone.
</details>

<details><summary>2. There are 60 people, 50 tables and 4 roles. How many permission records are managed per person versus with RBAC?</summary>

Per person: 60 × 50 = 3,000 records. With RBAC: 4 roles × 50 tables = 200 role-table records, plus 60 person-role links = 260 records. When someone changes team, only 1 person-role record changes.
</details>

<details><summary>3. A customer said "delete my data". You ran `DELETE` in the lakehouse. Are you done?</summary>

No. Old version files kept for time travel are still on disk; a cleanup such as `VACUUM` is needed. Backups, the feature store, files downloaded by analysts and exports sent to partners must also be found with lineage and cleaned. If crypto-shredding is used, deleting the customer's key makes every copy unreadable at once.
</details>
