## Why does this matter?

A data engineer's code usually doesn't run on their own computer but on a server: a virtual machine in the cloud, a Docker container or a Kubernetes pod. Almost all of these machines run **Linux**, and most have no screen, mouse or windows. The only way to talk to them is the **command line**, or **terminal**.

The command line is essential for:

- Connecting to a remote server and looking at a log file.
- Seeing the first lines of a 10 GB CSV, or counting its lines, without opening it.
- Writing a small script that does the same job automatically every night, and scheduling it.
- Setting who can read a file.

> **In real life:** A graphical interface is like a restaurant menu: the options are ready and you point at one. The command line is like walking into the kitchen and telling the cook exactly what you want. You need to know more, but you can have anything done, in any order, again and again.

## The file system: everything is a tree

In Linux all files live in a single tree. The root of the tree is the `/` (root) folder.

```
/                      root
├── home/              users' folders
│   └── ayse/          Ayşe's home folder (~)
│       ├── satislar.csv
│       └── scripts/
│           └── yedekle.sh
├── etc/               system settings
├── var/log/           system logs
└── tmp/               temporary files
```

**Absolute and relative paths:**

- An **absolute path** starts at the root: `/home/ayse/scripts/yedekle.sh`. It points to the same file wherever you are.
- A **relative path** starts where you are. Inside `/home/ayse`, the same file is `scripts/yedekle.sh`.
- `.` means the current folder, `..` the parent folder, `~` your home folder.

**Example:** you are in `/home/ayse/scripts`. Which file is `../satislar.csv`? `..` takes you up to `/home/ayse`, then `satislar.csv`: so `/home/ayse/satislar.csv`.

## The most used commands

| Command | What it does | Example |
|---|---|---|
| `pwd` | Where am I? | `/home/ayse` |
| `ls -l` | What's in the folder? (detailed) | permissions, size, date |
| `cd folder` | Enter a folder | `cd scripts`, `cd ..` |
| `cat file` | Print the whole file | for small files |
| `head -n 5 file` | First 5 lines | look at the header of a big CSV |
| `tail -n 20 file` | Last 20 lines | look at the end of a log (`tail -f` follows live) |
| `wc -l file` | Line count | how many records in the CSV? |
| `grep word file` | Lines containing the word | search a log for "ERROR" |
| `sort`, `uniq -c` | Sort, count repeats | most frequent values |
| `cut -d, -f2` | 2nd comma-separated column | take one column from a CSV |
| `cp`, `mv`, `rm` | Copy, move, delete | `rm` can't be undone! |
| `mkdir -p a/b` | Create folders | |
| `find . -name "*.csv"` | Find files | |
| `du -sh *` | How much space does each folder use? | when the disk fills up |

## Pipes: combining small tools

The core Unix idea: each tool does one job well. Big jobs are done by combining these tools with a **pipe** (`|`). A pipe makes the output of the command on the left the input of the one on the right.

**Hand-worked example.** A web server's `access.log` has 10 lines. Each line looks like this:

```
192.168.1.5 - - [22/Dec/2026:09:14:02] "GET /urunler HTTP/1.1" 200 512
```

The first field is the IP that sent the request; the second-to-last is the HTTP status code. Question: **which IP sent the most requests?**

```bash
cut -d' ' -f1 access.log | sort | uniq -c | sort -nr
```

Step by step:

1. `cut -d' ' -f1 access.log`: split each line at spaces, take the 1st piece. Output: 10 IPs.
2. `sort`: sort the IPs alphabetically. Identical IPs are now next to each other.
3. `uniq -c`: count identical lines that are next to each other.
4. `sort -nr`: sort by number (`-n`), largest first (`-r`).

Result:

```
      4 192.168.1.5
      3 10.0.0.7
      2 172.16.0.3
      1 192.168.1.9
```

Second question: **how many 500 (server error) responses are there?**

```bash
grep " 500 " access.log | wc -l      # → 3
```

`grep " 500 " access.log` alone shows that all three are `POST /odeme` (payment) requests from `192.168.1.5`. The problem is on the payment page.

**Why `sort` before `uniq`?** `uniq` only merges identical lines that are **next to each other**. In an unsorted list, if the same IP appears in three different places, it is counted as three separate lines.

**Redirection:**

- `command > file`: write output to a file (overwrites it if it exists).
- `command >> file`: append to the end of the file.
- `command 2> errors.log`: write error messages to a separate file.

You can try these commands yourself in the mini terminal below.

<!-- sim:shelllab -->

## Permissions: who can do what?

Strings like `-rwxr-xr--` in the `ls -l` output are a file's permissions. The first character is the type (`-` file, `d` folder). The next 9 characters are three groups of three:

| Group | Who? |
|---|---|
| First 3 | The file's owner (user) |
| Middle 3 | Users in the file's group (group) |
| Last 3 | Everyone else (others) |

In each group `r` is read, `w` write, `x` execute permission. `-` means that permission is missing.

**Writing them as numbers.** Each permission is a number: `r = 4`, `w = 2`, `x = 1`. Each group's digit is the sum of its open permissions.

**Hand-worked example:** which number is `rwxr-xr--`?

- Owner: `rwx` = 4 + 2 + 1 = **7**
- Group: `r-x` = 4 + 0 + 1 = **5**
- Others: `r--` = 4 + 0 + 0 = **4**

So `chmod 754 file`. The other direction: `chmod 640` = owner 6 (4 + 2 = `rw-`), group 4 (`r--`), others 0 (`---`) → `rw-r-----`.

<!-- fig:chmodlab -->

> **In real life:** If a `.env` file containing a database password has `644` permissions, every user on the server can read the password. `chmod 600 .env` makes it readable only by its owner. SSH refuses to connect if a private key file's permissions are too open.

## Shell scripts: writing commands into a file

Instead of typing the same commands by hand every day, we put them in a **script** file:

```bash
#!/bin/bash
# daily_report.sh: extracts an error summary from yesterday's log
set -euo pipefail                      # stop on errors, forbid undefined variables

DATE=$(date -d "yesterday" +%F)        # e.g. 2026-12-21
LOG="/var/log/web/access_${DATE}.log"
OUT="/home/ayse/reports/errors_${DATE}.txt"

if [ ! -f "$LOG" ]; then
  echo "Log not found: $LOG" >&2
  exit 1
fi

mkdir -p "$(dirname "$OUT")"
TOTAL=$(wc -l < "$LOG")
ERRORS=$(grep -c '" 5[0-9][0-9] ' "$LOG" || true)

echo "Date: $DATE  Total requests: $TOTAL  5xx errors: $ERRORS" > "$OUT"
grep '" 5[0-9][0-9] ' "$LOG" | cut -d' ' -f1 | sort | uniq -c | sort -nr | head -5 >> "$OUT"
echo "Report written: $OUT"
```

The important parts:

- `#!/bin/bash` (shebang): says which program runs this file.
- `set -euo pipefail`: a seat belt. `-e` stops the script when a command fails, `-u` stops it when an undefined variable is used, `pipefail` also catches failures in the middle of a pipe. Without this line the script ignores errors, carries on and may produce a wrong report.
- `$(command)`: puts a command's output into a variable.
- Always quote variables (`"$LOG"`): without quotes, a file name containing spaces breaks.

To run it, first give permission, then run:

```bash
chmod +x daily_report.sh
./daily_report.sh
```

## Cron: scheduling jobs

**cron** is Linux's clock-driven job scheduler. In the file opened with `crontab -e`, each line is a job:

```
# minute hour day_of_month month day_of_week  command
0 2 * * *        /home/ayse/scripts/daily_report.sh >> /home/ayse/cron.log 2>&1
```

The five fields answer "when?". `*` means "every".

**Hand-worked example:** when does `0 9 * * 1-5` run?

- Minute `0`, hour `9`: at 09:00.
- Day of month `*`, month `*`: every day, every month.
- Day of week `1-5`: Monday (1) to Friday (5).

So **every weekday at 09:00**. `*/15 * * * *` means "when the minute is divisible by 15", so every 15 minutes (:00, :15, :30, :45).

<!-- fig:cronlab -->

Cron is enough for simple jobs. But when steps depend on each other ("load the orders first, then compute the report"), or you need retries on failure and notifications, an **orchestration** tool like Airflow is used (Data pipelines part).

## Other everyday tools

| Tool | What for? | Example |
|---|---|---|
| `ssh` | Connect securely to a remote server | `ssh ayse@10.0.0.7` |
| `scp` | Copy files to or from a server | `scp report.csv ayse@10.0.0.7:/tmp/` |
| `ps`, `top` / `htop` | Running programs, CPU and memory use | Which process is filling memory? |
| `kill PID` | Stop a program | A stuck script |
| `df -h` | How much disk space is left? | When a pipeline fails with "No space left" |
| `export VAR=value` | Define an environment variable | To keep passwords out of code |
| `curl` | HTTP requests from the command line | Testing an API |
| `less file` | Read a big file page by page | A 2 GB log |

## In Python

Shell commands can also be run from Python. But doing the same job in plain Python is usually safer and more portable:

```python
import subprocess, collections, pathlib

# Running a shell command from Python
out = subprocess.run(["wc", "-l", "access.log"], capture_output=True, text=True, check=True)
print(out.stdout)                         # '10 access.log'

# Plain-Python version of the same pipe: IPs with the most requests
ips = (line.split(" ")[0] for line in pathlib.Path("access.log").open())
print(collections.Counter(ips).most_common(3))
# [('192.168.1.5', 4), ('10.0.0.7', 3), ('172.16.0.3', 2)]

# Line count of a big file: line by line, without loading it into memory
with open("big.csv") as f:
    n = sum(1 for _ in f)
```

## Problems and fixes

**1. The script keeps going even though it failed.**
- *Detect:* the script finishes "successfully" but the output is empty or wrong.
- *Fix:* put `set -euo pipefail` at the top of every script; check the result of important steps.
- *Example:* `cd /data/folder` failed (no such folder) but the script carried on, and `rm -rf *` ran in the wrong folder.

**2. The script works when run by hand but not from cron.**
- *Detect:* redirect cron output to a log file (`>> cron.log 2>&1`) and read the error.
- *Fix:* use absolute paths in the script; define the environment variables it needs inside the script. Cron runs in a very limited environment and doesn't know your terminal's settings.
- *Example:* the script says `python`, but the folder where Python is installed isn't in cron's PATH. Fix: write `/usr/bin/python3`.

**3. The disk is full.**
- *Detect:* find which disk is full with `df -h`, and which folder grew with `du -sh *`.
- *Fix:* compress or delete old logs (logrotate); clean up temporary files at the end of a pipeline.
- *Example:* a pipeline leaves 5 GB of temporary files every night; after 20 days the 100 GB disk fills and everything stops.

**4. Secrets are open to everyone.**
- *Detect:* check the permissions of password and key files with `ls -l`; search scripts for plain-text passwords (`grep -r "password" .`).
- *Fix:* `chmod 600`; move passwords out of code into environment variables or a secret manager.
- *Example:* `config.sh` contains `DB_PASS=Kahve123` and the file was pushed to Git.

**5. The computer freezes when you try to open a big file.**
- *Detect:* check the file size first with `ls -lh`.
- *Fix:* `head`, `tail`, `less`, `wc -l` and `grep` read the file line by line instead of loading it into memory. Use them.
- *Example:* instead of opening an 8 GB CSV in a text editor, `head -n 5 file.csv` shows its header in a second.

## Common mistakes

- **Running `rm -rf` without thinking.** There is no recycle bin. Look at what will be deleted with `ls` first.
- **Using `uniq` without `sort`.** The counts come out wrong.
- **Mixing up `>` and `>>`.** `>` wipes the file's content and overwrites it.
- **Giving `chmod 777` to everything.** Giving every permission to everyone "to make the permission error go away" is a big security hole.

## Test yourself

<details><summary><b>1. What is the numeric form of <code>rw-r-----</code>? Who can read this file?</b></summary>

Owner `rw-` = 4 + 2 = 6, group `r--` = 4, others `---` = 0. So **640**. The owner can read and write, group members can only read, others can do nothing.
</details>

<details><summary><b>2. In <code>satislar.csv</code> the 2nd column is the city. How do you list the number of sales per city, largest first? (Without the header line.)</b></summary>

```bash
tail -n +2 satislar.csv | cut -d, -f2 | sort | uniq -c | sort -nr
```

`tail -n +2` starts from line 2, skipping the header. Then the city column is taken, sorted, counted and sorted by count.
</details>

<details><summary><b>3. When does <code>30 23 * * 0</code> run?</b></summary>

Minute 30, hour 23, every day and every month, but day of week 0 = Sunday. So **every Sunday at 23:30**.
</details>
