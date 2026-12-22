## Why does this matter?

"It worked on my machine" is one of the best-known sentences in software. A pipeline runs fine on your laptop but fails on the server, because:

- The server has Python 3.9; you have 3.12.
- You have pandas 2.2 installed; the server has 1.5.
- A system library is installed on your computer but not on the server.
- A colleague tries to set up the same project and spends half a day on installation errors.

**Docker** solves this by turning the application, **together with everything it needs to run** (operating system files, Python version, libraries, code, settings), into a single package. That package runs the same way everywhere: on your computer, on your colleague's computer, on the test server and in the cloud.

> **In real life:** Docker's name and logo come from the **shipping containers** on cargo ships. Before containers, every load (sacks, barrels, crates) was put on a ship differently and needed separate work at every port. With a standard container, whatever is inside, every crane, ship and truck handles it the same way. A Docker container likewise runs the same way on every machine, whatever is inside.

## Images and containers

There are two basic concepts, and they are often confused:

| | Image | Container |
|---|---|---|
| What is it? | A ready, unchanging package (a template) | A running copy started from an image |
| Analogy | A cake recipe or mould | A cake from that mould |
| Programming analogy | Class | Object (instance) |
| How many? | One image | As many containers as you want from the same image |
| Does it change? | No | Yes; but changes are lost when the container is deleted |

```bash
docker pull postgres:16          # download the image
docker run -d --name db1 postgres:16   # start a container from it
docker run -d --name db2 postgres:16   # a second container from the same image
docker ps                        # running containers
docker stop db1 && docker rm db1 # stop and delete
```

## Containers versus virtual machines

A virtual machine (VM) is also based on the idea of "package everything". The difference is what's inside the package:

| | Virtual machine | Container |
|---|---|---|
| What's inside? | A full operating system (including its own kernel) | Only the application and its libraries; shares the kernel with the host |
| Size | Usually several GB | Usually tens to hundreds of MB |
| Start-up time | Minutes | Seconds or less |
| How many on one machine? | A few | Dozens, hundreds |
| Isolation | Stronger | Weaker (same kernel) |

**By hand.** You'll run 10 services on a server with 16 GB of memory. Say each VM's operating system uses about 1 GB on its own: 10 VMs use 10 GB just for operating systems, leaving 6 GB for the services. With containers the operating system kernel is single and shared, so most of those 10 GB stay available to the services.

## Dockerfile: the recipe for an image

You describe your own image with a **Dockerfile**:

```dockerfile
# 1. Starting point: a small Linux with Python 3.12
FROM python:3.12-slim

# 2. The working folder inside the container
WORKDIR /app

# 3. First copy only the library list and install it
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 4. Then copy the rest of the code
COPY . .

# 5. The command that runs when the container starts
CMD ["python", "pipeline.py"]
```

```bash
docker build -t coffee-pipeline:1.0 .    # build the image and tag it
docker run --rm coffee-pipeline:1.0      # run it, delete the container when done
```

### Layers and the cache: why does order matter?

Each command in a Dockerfile creates a **layer**. Docker caches each layer. On the next build, if a layer's input hasn't changed, it uses the ready one. But if a layer changes, **every layer after it** is rebuilt.

**Hand-worked example.** Installing the libraries (`pip install`) takes 3 minutes. You changed only one line in `pipeline.py`.

*Bad order:* `COPY . .` then `RUN pip install`.
- `COPY . .` copies the whole folder. Because the code changed, this layer changed.
- The `pip install` after it runs again: **about 3 minutes**.

*Good order:* `COPY requirements.txt .`, `RUN pip install`, then `COPY . .`.
- `requirements.txt` didn't change, so the install layer comes from the cache.
- Only the last `COPY . .` runs again: **about 1 second**.

For someone who builds 30 times a day the difference is 30 × 3 minutes = **1.5 hours** of waiting, or half a minute. Rule: put **rarely changing things at the top, frequently changing things at the bottom**.

<!-- sim:layerlab -->

**To keep the image small:**

- Use a small base image like `python:3.12-slim` instead of `python:3.12`. The full version is about 1 GB; slim is a fraction of that.
- Use a `.dockerignore` file to keep things like `.git`, data files, `__pycache__` and `.env` out of the image.
- Use `pip install --no-cache-dir` so pip's cache isn't left in the image.

## Volumes: containers are temporary, data isn't

When a container is deleted, everything written inside it is deleted too. That isn't a bug; it's the design: containers are temporary so they can be deleted at any time and recreated from the same image.

But you don't want orders to disappear when a database container is deleted. The solution is a **volume**: a storage area Docker keeps outside the container and attaches to it.

```bash
docker volume create pgdata
docker run -d --name db -e POSTGRES_PASSWORD=secret \
           -v pgdata:/var/lib/postgresql/data postgres:16
```

`-v pgdata:/var/lib/postgresql/data` says: the folder where PostgreSQL writes its data is actually the `pgdata` volume. Even if the container is deleted and recreated, the data stays.

<!-- fig:volumelab -->

There are two kinds of attachment:

| | Named volume | Bind mount |
|---|---|---|
| Written as | `-v pgdata:/var/lib/postgresql/data` | `-v $(pwd)/code:/app` |
| Where is the data? | Somewhere Docker manages | In a specific folder on your computer |
| What for? | Persistent data like database data | Linking code live into the container during development |

## Networks: how do containers find each other?

Containers on the same Docker network reach each other **by name**. The pipeline container connects to the database not with `localhost` but with the database container's name (`db`), because `localhost` inside a container is that container itself.

To reach a container from outside (from your own computer), a port is **published**: `-p 5433:5432` means "connect my computer's port 5433 to the container's port 5432".

## Docker Compose: running several containers together

A real project usually has several services: a database, a pipeline, maybe a UI. Instead of starting each with `docker run`, you write them in a **docker-compose.yml** file:

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: coffee
      POSTGRES_PASSWORD: ${DB_PASSWORD}        # comes from the .env file
      POSTGRES_DB: sales
    volumes:
      - pgdata:/var/lib/postgresql/data        # data stays outside the container
    ports:
      - "5433:5432"                            # to connect from your computer
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U coffee -d sales"]
      interval: 5s
      retries: 10

  pipeline:
    build: .                                   # the Dockerfile in this folder
    environment:
      DB_URL: postgresql://coffee:${DB_PASSWORD}@db:5432/sales   # 'db' = the service name
    depends_on:
      db:
        condition: service_healthy             # don't start before the database is ready

  adminer:                                     # to look at the database from a browser
    image: adminer
    ports:
      - "8080:8080"

volumes:
  pgdata:
```

```bash
docker compose up -d              # start everything in the background
docker compose logs -f pipeline   # follow the pipeline's logs
docker compose down               # stop and delete the containers (volumes stay)
docker compose down -v            # delete the volumes too (data is gone!)
```

With this file a new team member needs only two commands to set up the project: `git clone` and `docker compose up`.

Watch out: `depends_on` on its own only sets the **start order**. It doesn't guarantee the database is ready to accept connections. That's why `healthcheck` and `condition: service_healthy` are used together.

## Where you meet it in ML and data engineering

| Situation | Docker's role |
|---|---|
| Serving a model as an API | Model + code + libraries in one image; the same result in every environment |
| Trying Airflow, Spark or Kafka locally | Set up with Compose in a few minutes |
| Running a pipeline in the cloud | Cloud services run images directly |
| Kubernetes | What Kubernetes runs is containers |
| CI/CD | Tests run in a clean container every time |
| Reproducibility | Rerunning a model from a year ago with the same image in the same environment |

## Problems and fixes

**1. The data disappeared when the container was deleted.**
- *Detect:* check with `docker inspect` whether the container has a volume.
- *Fix:* always use a volume for persistent data; use `docker compose down -v` with care.
- *Example:* a week of test data was lost when a PostgreSQL container running without a volume was deleted with `docker rm`.

**2. The pipeline gets "connection refused" from the database.**
- *Detect:* does the connection address say `localhost`? Is the database container ready?
- *Fix:* connect to the service in the same Compose file by name (`db:5432`); use `healthcheck` and `service_healthy`.
- *Example:* `DB_URL=postgresql://...@localhost:5432/...` was trying to connect to the pipeline container itself; `@db:5432` fixed it.

**3. Every small code change makes the build take minutes.**
- *Detect:* look at which steps in the build output are not `CACHED`.
- *Fix:* copy and install `requirements.txt` first, copy the code last; add a `.dockerignore`.
- *Example:* in the example above the build went from 3 minutes to 1 second.

**4. The image is too big.**
- *Detect:* check sizes with `docker images` and which layer is big with `docker history`.
- *Fix:* a slim base image, `--no-cache-dir`, `.dockerignore`; a multi-stage build if needed (don't carry build tools into the final image).
- *Example:* a 4 GB data file in the project folder had slipped into the image through `COPY . .`.

**5. Passwords are left inside the image.**
- *Detect:* `ENV PASSWORD=...` in the Dockerfile, or a `.env` file copied into the image.
- *Fix:* pass passwords at run time as environment variables or secrets; add `.env` to `.dockerignore`.
- *Example:* the image was pushed to a registry, and anyone who pulled it could see the database password with `docker history`.

## Common mistakes

- **Using a container like a virtual machine.** Going inside it to install packages and change settings by hand. These are lost when the container is deleted; changes belong in the Dockerfile.
- **Trusting the `latest` tag.** `postgres:latest` may be one version today and another tomorrow. Pin the version: `postgres:16.4`.
- **Thinking `localhost` inside a container is the host computer.**
- **Loading several jobs into one container.** General rule: one container, one process. The database and the pipeline belong in separate containers.

## Test yourself

<details><summary><b>1. What's the difference between an image and a container?</b></summary>

An image is an unchanging template (like a recipe or mould). A container is a running copy started from that image. You can start as many containers as you like from the same image. Changes made in a container are lost when it is deleted.
</details>

<details><summary><b>2. In a Dockerfile, <code>COPY . .</code> comes before <code>RUN pip install</code>. Installation takes 4 minutes, and you change only code and build 20 times a day. How much time do you lose per day, and how do you fix it?</b></summary>

Installation reruns on every build: 20 × 4 = **80 minutes**. The fix: `COPY requirements.txt .` and `RUN pip install` first, then `COPY . .`. The install layer then comes from the cache and the build takes a few seconds.
</details>

<details><summary><b>3. In a Compose file, the pipeline service tries to connect to the database at <code>localhost:5432</code> and fails. Why?</b></summary>

`localhost` inside the pipeline container is the pipeline container itself. PostgreSQL isn't running there. It must connect to the database service by name: `db:5432`.
</details>
