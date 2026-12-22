## Why does this topic matter?

On the [Cloud](#cloud) page we saw resources such as machines, buckets, networks and permissions. You can create them by clicking around the provider's web console. But:

- When you need to build the same environment a second time for testing, will you remember how you set those 47 options?
- If someone changes a security setting by mistake, how do you know when and who?
- Where does a new teammate learn how the infrastructure was built?

**Infrastructure as Code (IaC)** means defining infrastructure by **writing code** rather than clicking. The code lives in Git, gets reviewed (code review), keeps its history, and the same code rebuilds the same environment as many times as you like. The most common tool here is **Terraform**.

> **In real life:** The difference between cooking "by eye" and cooking from a written recipe. A dish made by eye comes out a bit different every time, and only the cook knows how. A recipe lets anyone make the same dish, can be corrected and can be shared. Terraform is a recipe for infrastructure. A smart one, too: it looks at the kitchen, says "the oven is already on, the salt is already in", and does only the missing steps.

## 1. The declarative approach

There are two ways:

- **Imperative:** "create a machine, then create another one, then change this setting." You write the steps. Run the script twice and you have 4 machines.
- **Declarative:** "there should be 3 machines." You write only the **desired result**. Terraform looks at how many machines exist now and closes the gap: if there are 2 it adds 1, if there are 5 it removes 2, if there are 3 it does nothing.

Terraform is declarative. That's why applying the same code again and again is safe: it's **idempotent**.

## 2. Terraform's language: HCL

Terraform code is written in **HCL** (HashiCorp Configuration Language) in `.tf` files.

```hcl
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
  backend "s3" {                                 # where the state is kept
    bucket = "company-terraform-state"
    key    = "data-platform/prod.tfstate"
    region = "eu-central-1"
  }
}

provider "aws" {
  region = var.region
}

variable "region"       { default = "eu-central-1" }
variable "worker_count" { default = 3 }

resource "aws_s3_bucket" "lake" {
  bucket = "company-data-lake-prod"
  lifecycle { prevent_destroy = true }           # don't let it be deleted by mistake
}

resource "aws_s3_bucket_versioning" "lake" {
  bucket = aws_s3_bucket.lake.id                 # dependency: the bucket is created first
  versioning_configuration { status = "Enabled" }
}

resource "aws_instance" "worker" {
  count         = var.worker_count
  ami           = "ami-0abc123"
  instance_type = "t3.large"
  tags = { Name = "worker-${count.index}", owner = "data-team" }
}

output "lake_bucket" { value = aws_s3_bucket.lake.bucket }
```

The core pieces:

| piece | job |
|---|---|
| `provider` | which platform to talk to: `aws`, `google`, `azurerm`, `kubernetes`, `snowflake` … |
| `resource` | a managed resource: a bucket, machine, database, IAM role |
| `variable` | a value passed in from outside; lets the same code serve different environments |
| `output` | information handed out from the created resources (bucket name, database address) |
| `data` | an existing resource that Terraform reads but doesn't manage |
| `count`, `for_each` | creating several of the same resource |

From the references between resources (`aws_s3_bucket.lake.id`), Terraform builds a **dependency graph** and creates resources in the right order, creating independent ones in parallel.

## 3. The workflow: init, plan, apply

<!-- fig:tfflow -->

- `terraform init`: downloads providers and connects the state location.
- `terraform plan`: **shows what will change and changes nothing.**
- `terraform apply`: carries out the plan.
- `terraform destroy`: deletes everything in the code. (Used with care.)

**Reading plan output** is Terraform's most important skill:

| sign | meaning |
|---|---|
| `+` | will be created |
| `~` | will be changed in place |
| `-` | will be destroyed |
| `-/+` | will be destroyed and recreated (replaced) |

**Worked example:** there are 2 workers now (t3.small). In the code, the worker count goes up to 3, the type becomes t3.large and bucket versioning is turned on.

- `worker[0]` and `worker[1]`: the type changes, an in-place change → **2 changes**.
- `worker[2]`: new → **1 add**.
- bucket versioning: an in-place change → **1 change**.
- Result: `Plan: 1 to add, 3 to change, 0 to destroy.`

But if the machine image (AMI) had changed in the code as well, that's a setting that can't be changed in place, so the two old workers would be destroyed and recreated with **-/+**: `Plan: 3 to add, 1 to change, 2 to destroy.` (The only "change" left is bucket versioning.) Two changes that look alike can have very different results. That's why **the plan is always read**.

<!-- sim:tfplan -->

## 4. State: Terraform's memory

Terraform keeps track of which real cloud resource each resource in your code corresponds to in a **state file** (`terraform.tfstate`). During a plan it compares three things: the **code** (desired), the **state** (known) and the **real state of the cloud**.

Rules for state:

- **In a team, state lives somewhere remote (a remote backend):** S3, GCS, Azure Storage or Terraform Cloud. If everyone has their own local copy, everyone sees a different world.
- **State is locked:** if two people run `apply` at the same time, the state can be corrupted. The backend prevents this with a lock.
- **State isn't put in Git:** it can contain sensitive values such as database passwords. It's kept in an encrypted backend.
- **It isn't edited by hand:** where needed, commands like `terraform state mv` and `terraform import` are used.

### Drift: when code and reality diverge

If someone changes a setting by hand in the console, the real world drifts away from the code. This is called **drift**. The next `plan` shows the difference, and `apply` sets it back to what the code says. If the manual change should stay, it has to be written into the code. The rule: **don't change resources Terraform manages by hand.**

To bring an old resource created by hand in the console under Terraform, use `terraform import`.

## 5. Modules: reusable infrastructure

A **module** is a package of resources used together: "a data lake = bucket + versioning + encryption + lifecycle rules + access role". A module is written once and used in different places with different variables.

```hcl
module "lake_dev" {
  source       = "./modules/data_lake"
  env          = "dev"
  retention_d  = 30
}

module "lake_prod" {
  source       = "./modules/data_lake"
  env          = "prod"
  retention_d  = 3650
}
```

**By hand:** the `data_lake` module creates 12 resources. Called 3 times for dev, staging and prod, that's 3 × 12 = **36 resources** from a single module of about 60 lines. Changing one line in the module fixes a security setting in all three environments. By hand, you'd have to check 36 resources one by one.

Modules can also be taken ready-made from public registries (the Terraform Registry): for example, a ready-made module for setting up a VPC.

## 6. Environments and alternatives

**Separating environments:** dev, staging and prod use separate state files. Two common ways: a separate folder per environment (each calling the same module with different variables), or Terraform **workspaces**. Separate folders are more explicit and lower the risk of changing prod by mistake.

| tool | note |
|---|---|
| **Terraform** | the most common; a huge number of providers |
| **OpenTofu** | the open-source fork created after Terraform's 2023 licence change; the same language |
| **Pulumi** | writing infrastructure in general-purpose languages such as Python, TypeScript or Go |
| **AWS CloudFormation, AWS CDK** | AWS only; CDK with TypeScript or Python |
| **Azure Bicep, Google Cloud Deployment Manager** | provider-specific |

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| reproducible infrastructure | setting up the training environment (GPU cluster, buckets, roles) the same way every time |
| modules | giving every new ML project the same standard data lake, feature store and monitoring setup |
| environments | testing a model first on identical infrastructure in staging |
| IAM resources | running a training job with a role that can read only its own data |
| code review | reviewing infrastructure changes through pull requests too |
| `destroy` | removing experiment environments with one command, leaving nothing behind |
| data platform providers | Snowflake databases, Databricks clusters, Airflow connections |

## Problems: how to detect them and how to fix them

**1. Accidental destroys.**
- *Detect:* the plan output has `-` or `-/+` lines, and they're important resources.
- *Fix:* `prevent_destroy` on important resources; in CI, stop the automatic `apply` if the plan deletes anything; put data-holding resources in a separate state.
- *Example:* when a bucket's region was changed, Terraform wanted to destroy and recreate it. Thanks to `prevent_destroy`, `apply` failed and the data was safe; the move was done with a separate plan.

**2. Drift.**
- *Detect:* `plan` shows changes even though nobody changed the code.
- *Fix:* restrict console permissions; run `plan` regularly (say every night) and alert on drift; move necessary manual changes into code.
- *Example:* during an emergency, an engineer had opened a port on a security group from the console. The nightly drift check reported it the next morning.

**3. State conflicts or corruption.**
- *Detect:* "state lock" errors; two people's `apply` runs overwrote each other.
- *Fix:* a remote backend that supports locking; run `apply` only from CI; keep versioned backups of the state.
- *Example:* two developers ran `apply` with local state on their own machines and tried to create two databases with the same name. A remote backend and locking were added.

**4. Secrets in state.**
- *Detect:* the state file contains a database password in plain text.
- *Fix:* keep state in an encrypted backend with restricted access; generate and keep secrets in a secret manager; never put state in Git.
- *Example:* `terraform.tfstate` had been added to a Git repository by mistake; the password in it was changed, the file was scrubbed from history and added to `.gitignore`.

**5. One huge state.**
- *Detect:* `plan` takes 15 minutes; thousands of resources are checked even for a small change; teams wait on each other.
- *Fix:* split the state by area: networking, data platform, ML, one per team.
- *Example:* a single state with 3,000 resources was split into 6; every plan dropped under 1 minute.

## In Python

**Checking the plan automatically in CI: stop if anything is deleted.**

```python
import json, subprocess, sys

subprocess.run(["terraform", "plan", "-out=plan.out"], check=True)
plan = json.loads(subprocess.run(["terraform", "show", "-json", "plan.out"],
                                 capture_output=True, text=True, check=True).stdout)

to_delete = [r["address"] for r in plan["resource_changes"]
             if "delete" in r["change"]["actions"]]

if to_delete:
    print("This plan deletes the following resources; manual approval needed:")
    for address in to_delete:
        print("  -", address)
    sys.exit(1)                     # the CI step fails, so apply doesn't run
print("No deletions; apply can run safely.")
```

**Defining the same infrastructure in Python (Pulumi):**

```python
import pulumi
import pulumi_aws as aws

lake = aws.s3.Bucket("lake", bucket="company-data-lake-dev",
                     opts=pulumi.ResourceOptions(protect=True))     # the equivalent of prevent_destroy
aws.s3.BucketVersioningV2("lake-versioning", bucket=lake.id,
                          versioning_configuration={"status": "Enabled"})
workers = [aws.ec2.Instance(f"worker-{i}", ami="ami-0abc123", instance_type="t3.large")
           for i in range(3)]
pulumi.export("lake_bucket", lake.bucket)
```

## Common mistakes

- **Running `apply -auto-approve` without reading the plan.**
- **Keeping state on a local machine or putting it in Git.**
- **Changing Terraform-managed resources from the console.**
- **Putting everything into one giant file and one state.**
- **Not pinning provider and module versions.** A new version can produce a different plan from the same code.
- **Writing passwords into `.tf` files.** Use variables and a secret manager.

## Test yourself

<details><summary><b>1. The code says `count = 4`, the state records 6 workers, and all 6 workers are running in the cloud. What does `plan` show?</b></summary>

`worker[4]` and `worker[5]` will be destroyed: `Plan: 0 to add, 0 to change, 2 to destroy.` In the declarative approach the code says "there should be 4", and Terraform removes the extras.
</details>

<details><summary><b>2. An engineer raised the backup retention of a Terraform-managed database from 7 to 30 days in the console. The code still says 7 days. What will the next `apply` do? What's the right way?</b></summary>

This is **drift**. The next `apply` **sets it back to 7 days**, as the code says. The right way: if the change is wanted, write it into the code (`backup_retention_period = 30`), review it in a pull request and apply it that way.
</details>

<details><summary><b>3. A module creates 9 resources. Dev and prod environments are set up for each of 4 ML projects. How many resources are created in total? When a bug in the module is fixed, how many places are updated?</b></summary>

4 projects × 2 environments = 8 module calls; 8 × 9 = **72 resources**. The bug is fixed in **one place**, the module; running `plan` and `apply` for each call updates all 8 setups.
</details>
