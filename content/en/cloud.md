## Why does this topic matter?

Think about what a data team needs: disks to store terabytes of data, 50 machines that run for a few hours each night, GPUs one day a week for model training, a prediction API that stays up 24/7. Buying all of this, putting it in a server room, cooling it, maintaining it and replacing it when it breaks is both expensive and slow: a new server can take weeks to arrive.

**Cloud computing** means **renting** these resources over the internet: they're switched on within minutes when needed, switched off when the job is done, and you pay only for what you use. Today most data and ML systems run on AWS, Google Cloud (GCP) or Microsoft Azure.

> **In real life:** Think about getting around. Owning a car (**on-premise**): you control everything, but you pay tax, insurance and maintenance even while it sits in the garage. Renting a car (**IaaS**): you drive, but the company handles maintenance. A car with a driver (**PaaS**): you just say where to go. A taxi (**serverless**): you pay only for the distance you ride, and nothing while the car is empty. Public transport (**SaaS**): you use a ready-made service and manage nothing.

## 1. The core traits of the cloud

- **On-demand:** a machine is up within minutes; there's no purchasing process.
- **Elasticity:** add resources when load rises, remove them when it falls.
- **Pay-as-you-go:** pay per second, hour, GB or request.
- **Regions and availability zones:** providers have data centres in different parts of the world. A **region** (say Frankfurt) is made of several independent **availability zones** (AZs): separate buildings, separate power and network. Spreading an application over two AZs protects against a data centre going down (see [System design](#system-design)).

**By hand: why rent?** A model training job needs 40 GPU hours a month. Buying a GPU server costs &#36;30,000 and it will be used for 3 years: about &#36;833 a month, while it sits idle for about 680 hours of each month. If the same GPU costs &#36;4 an hour in the cloud, that's 40 × 4 = **&#36;160** a month. But if the GPU were used 600 hours a month, it would cost &#36;2,400 in the cloud and buying would make more sense. The cloud's real advantage shows up **when usage is low or bursty**.

## 2. Service models: IaaS, PaaS, SaaS and serverless

| model | what you provide | what the provider manages | example |
|---|---|---|---|
| **IaaS** (Infrastructure as a Service) | you set up virtual machines and manage the OS and software | hardware, network, virtualisation | AWS EC2, Google Compute Engine, Azure Virtual Machines |
| **PaaS** (Platform as a Service) | you hand over your code or data | servers, OS, runtime, scaling | Google App Engine, AWS Elastic Beanstalk, managed databases (RDS, Cloud SQL) |
| **Serverless / FaaS** | you write just a function; it runs when a request arrives | everything; no resources are held while idle | AWS Lambda, Google Cloud Functions, Azure Functions |
| **SaaS** (Software as a Service) | you just use it | the whole application | Gmail, Salesforce, Notion |

"Serverless" doesn't mean there are no servers; it means **you don't see or manage** them. The data world also has "serverless" query engines such as BigQuery, Snowflake and Athena: you don't start a cluster; you pay per query or per data scanned.

<!-- fig:sharedresp -->

## 3. Core building blocks

### Compute

- **Virtual machines (VMs):** the most flexible option. You choose the amount of CPU, memory and GPU.
- **Container services:** managed services that run Docker images (AWS ECS/Fargate, Google Cloud Run, Azure Container Apps) and managed Kubernetes (EKS, GKE, AKS). See [Docker](#docker) and [Kubernetes](#kubernetes).
- **Serverless functions:** short, event-triggered jobs. For example, "process a new file when it lands in S3".

### Storage

| type | what it's for | example |
|---|---|---|
| **object storage** | a file store of unlimited size; the foundation of the data lake | Amazon S3, Google Cloud Storage, Azure Blob Storage |
| **block storage** | a disk attached to a VM | AWS EBS, Google Persistent Disk |
| **file storage** | a shared folder many machines mount at once | AWS EFS, Google Filestore |

Object storage costs are cut with storage classes priced by how often the data is read (see [Data lake](#data-lake)).

### Networking: VPC

A **VPC (Virtual Private Cloud)** is your own network inside the cloud, isolated from the outside world.

- **Subnets:** pieces of the VPC. Machines in a **public subnet** can be reached from the internet (for example a load balancer). Those in a **private subnet** can't (databases, processing machines).
- **Security groups / firewall rules:** who can connect to which machine on which port. For example, "the database accepts connections only from the application servers, on port 5432".
- **NAT gateway:** lets machines in a private subnet reach out (say to download packages) without anyone being able to reach in.

### IAM: who can do what, to what?

**IAM (Identity and Access Management)** is the security centre of the cloud. It asks three questions: **who** (user, group, service account), **to what** (which bucket, which database), **can do what** (read, write, delete).

```json
{
  "Effect": "Allow",
  "Action": ["s3:GetObject"],
  "Resource": "arn:aws:s3:::company-lake/raw/orders/*"
}
```

This policy grants only **read** access to files under `raw/orders/`; it gives no right to write, delete or see other folders.

**The principle of least privilege:** every person and every application should get **just enough** permission to do its job, no more. Applications should use **service accounts** (service accounts, IAM roles) rather than human accounts, and prefer short-lived credentials over permanent keys.

## 4. Equivalents across the three providers

| need | AWS | Google Cloud | Azure |
|---|---|---|---|
| virtual machine | EC2 | Compute Engine | Virtual Machines |
| object storage | S3 | Cloud Storage | Blob Storage / ADLS Gen2 |
| serverless function | Lambda | Cloud Functions / Cloud Run functions | Functions |
| running containers | ECS, Fargate | Cloud Run | Container Apps |
| managed Kubernetes | EKS | GKE | AKS |
| managed relational database | RDS, Aurora | Cloud SQL, AlloyDB | Azure SQL Database |
| data warehouse | Redshift | BigQuery | Synapse Analytics / Fabric |
| Spark | EMR, Glue | Dataproc | HDInsight, Databricks |
| streaming | Kinesis, MSK | Pub/Sub, Dataflow | Event Hubs, Stream Analytics |
| orchestration | MWAA (Airflow), Step Functions | Cloud Composer (Airflow) | Data Factory |
| ML platform | SageMaker | Vertex AI | Azure Machine Learning |
| identity and access | IAM | Cloud IAM | Entra ID + RBAC |

The concepts are the same across all three; only the names differ. Learning one well makes moving to the others easier.

## 5. Pricing models

| model | how | when |
|---|---|---|
| **on-demand** | per hour or second, no commitment | experiments, irregular loads |
| **reserved / committed use / savings plan** | a 1–3 year usage commitment; usually 30–70% off on-demand | steady loads running 24/7 |
| **spot / preemptible** | the provider's spare capacity; 60–90% off, but the provider can take the machine back at short notice | interruption-tolerant batch jobs, Spark workers, experimental training |
| **serverless** | per request or resource used | low or bursty traffic |

**Data egress fees:** moving data **into** the cloud is usually free, but data going **out** to the internet or to another region is charged per GB. A pipeline copying 50 TB to another cloud every month, at &#36;0.09 per GB, runs up 50,000 × 0.09 = **&#36;4,500** a month in egress. For cost optimisation, see [FinOps](#finops).

The simulation below compares a virtual machine with serverless for a prediction API. With the example prices and a peak 5 times the average, the two options cost the same at about **19 million** requests a month: below that serverless is cheaper, above it the VM is.

<!-- sim:cloudcost -->

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| object storage | training data, model files (artifacts), the data lake |
| GPU VMs and spot | model training; running experiments cheaply on spot (with checkpoints) |
| serverless functions | processing data when a new file arrives, low-traffic prediction APIs |
| managed ML platforms | training, model registry and deployment with SageMaker, Vertex AI, Azure ML |
| VPC and private subnets | running a model that handles customer data in a network closed to the internet |
| IAM roles | letting a training job read only its own data folder |
| region choice | requirements that personal data stay in a given country (see [Governance](#governance)) |

## Problems: how to detect them and how to fix them

**1. A bucket left open to everyone.**
- *Detect:* the provider's security scan warns about a "public bucket"; a file's link opens without signing in.
- *Fix:* turn on "public access block" at the account level; share with time-limited signed links (presigned URLs); scan regularly.
- *Example:* a CSV with 2 million customer records had been forgotten in a bucket opened for a test. Public access block was turned on account-wide, the files were made private and the access logs were reviewed.

**2. Permissions that are too broad.**
- *Detect:* applications or users have `*` (everything) permissions; the IAM analysis tool shows unused permissions.
- *Fix:* least privilege; policies scoped by resource and action; regularly removing unused permissions.
- *Example:* an ETL job had `s3:*` and, because of a bug, deleted the wrong folder. Its permissions were narrowed to `GetObject` and `PutObject` on its own folders only.

**3. Forgotten resources.**
- *Detect:* the bill is higher than expected; VMs, disks and GPUs nobody knows about are running.
- *Fix:* require an owner and project tag on every resource; set budget alerts; switch development environments off automatically at night.
- *Example:* an 8-GPU machine started for an experiment sat idle for 3 weeks. At &#36;25 an hour, 504 hours × 25 = &#36;12,600. A budget alert and a rule to "shut down an idle GPU after 2 hours" were added.

**4. A surprise egress bill.**
- *Detect:* the "data transfer" line on the bill is large.
- *Fix:* compute in the region where the data lives; compress; cache frequently read data; remove unnecessary copies.
- *Example:* data in Frankfurt was read every night by a Spark cluster in Virginia. Moving the cluster to Frankfurt cut the egress fee to almost zero.

**5. The wrong region.**
- *Detect:* users see high latency, or the legal team is worried about data being outside the country.
- *Fix:* pick a region close to users and to where the data must legally stay; decide on regions deliberately from the start.
- *Example:* an API serving users in Turkey ran in a US region; every request had about 150 ms of round-trip latency. Moving to a European region brought it down to about 40 ms.

## In Python

**Working with object storage on AWS (boto3):**

```python
import boto3

s3 = boto3.client("s3")    # credentials aren't written in code: they come from the environment or an IAM role

s3.upload_file("model.pkl", "company-ml", "models/churn/v3/model.pkl")

# A signed download link valid for 1 hour: to share without making the bucket public
url = s3.generate_presigned_url("get_object",
                                Params={"Bucket": "company-ml", "Key": "models/churn/v3/model.pkl"},
                                ExpiresIn=3600)

# List the files in a folder with their sizes
for obj in s3.list_objects_v2(Bucket="company-lake", Prefix="raw/orders/")["Contents"]:
    print(obj["Key"], obj["Size"])
```

**The same with Google Cloud Storage:**

```python
from google.cloud import storage

bucket = storage.Client().bucket("company-ml")
bucket.blob("models/churn/v3/model.pkl").upload_from_filename("model.pkl")
```

**A serverless function (AWS Lambda, runs when a file lands in S3):**

```python
def handler(event, context):
    for record in event["Records"]:
        bucket = record["s3"]["bucket"]["name"]
        key = record["s3"]["object"]["key"]
        print(f"new file: s3://{bucket}/{key}")    # process the file here
```

## Common mistakes

- **Writing access keys into code or Git.** Use IAM roles, service accounts and a secret manager.
- **Running everything on-demand.** Reserved capacity for steady loads and spot for interruption-tolerant jobs save a lot.
- **Not using tags.** When the bill arrives, nobody knows which resource belongs to whom.
- **Relying on a single availability zone.** Spread important systems over at least two AZs.
- **Ignoring egress fees.** Bring the computation to the data.
- **Installing everything on VMs when a managed service exists.** Running your own database, Airflow or Kafka means taking on backups, upgrades and monitoring too.

## Test yourself

<details><summary><b>1. A VM costs &#36;0.40 an hour on-demand. The 1-year reserved price is 40% lower. If the VM runs 24/7, how much is saved per year? If it runs only 100 hours a month, does reserved make sense?</b></summary>

There are 8,760 hours in a year. On-demand: 8,760 × 0.40 = &#36;3,504. Reserved: 3,504 × 0.60 = &#36;2,102.40. Savings: **&#36;1,401.60**. At 100 hours a month, 1,200 hours a year, on-demand costs 1,200 × 0.40 = &#36;480, while reserved costs &#36;2,102.40 whether used or not. **It doesn't make sense.**
</details>

<details><summary><b>2. A serverless function runs for 0.5 seconds per request. A million requests cost &#36;0.20, and every second of run time costs &#36;0.0000083. What do 10 million requests a month cost?</b></summary>

Request fee: 10 × 0.20 = &#36;2. Run time: 10,000,000 × 0.5 = 5,000,000 seconds × 0.0000083 = &#36;41.50. Total about **&#36;43.50**.
</details>

<details><summary><b>3. Which subnet should a database sit in? How does the application server read from it?</b></summary>

The database should sit in a **private subnet**, not directly reachable from the internet. The application server is in the same VPC, so it connects over the private network. The database's security group allows connections only from the application servers' security group, and only on the database port (for example 5432 for PostgreSQL).
</details>
