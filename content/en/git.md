## Why does this topic exist?

A data science project is made of files that change over time: data preparation code, model training scripts, configuration files, notebooks, reports. Questions such as "why does the model that worked yesterday give worse results today?", "which version of the code did we compute this metric with?" or "two people changed the same file, which one is right?" can only be answered if every change is recorded. A **version control system** is software that records every past state of the files, who changed what and why, and how parallel work was combined. **Git**, written by Linus Torvalds in 2005 for the Linux kernel and today the de facto standard, is a **distributed** version control system: every developer's computer holds a full copy of the project's whole history. **GitHub** is a service that hosts Git repositories and adds code review (pull requests), issue tracking and automation on top; it is not Git itself.

You can memorise Git commands, but that is fragile: to know what a command will do in an unexpected situation you need to understand how Git stores its data. This page first builds that data model (objects, hashes, the commit graph, references), then explains merge, rebase and the undo commands through it, and finally gives a command guide for daily use. This site itself lives in a Git repository, and every page is published with a commit.

**In short:** Git is a distributed version control system that keeps a project's whole history in every copy; to use its commands with confidence you need to understand how it stores data, that is, objects, the commit graph and references.

## Git's data model: content-addressed objects

At Git's core is a **content-addressable store**: every piece of data is stored and found by a hash computed from its content. A file's identity is determined by its content, not its name or location. Git uses four kinds of **object**:

- A **blob** is the content of a file; its name and permissions are kept not in the blob but in the tree that points to it.
- A **tree** is a directory: a list of name, permissions and blob or tree id for each file or subdirectory in it.
- A **commit** is a snapshot of the project: the id of the top-level tree, the ids of the parent commits, author and date information, and the commit message.
- A **tag** is an object that gives a permanent name to a particular commit; it is used for version numbers.

Each object's id is the SHA-1 digest of the sequence made of the object's type, size and content:

$$\text{id}(o) = \text{SHA-1}\big(\text{type} \;\|\; \text{" "} \;\|\; \text{size} \;\|\; \texttt{\textbackslash 0} \;\|\; \text{content}\big)$$

**Terms:**
- $\text{type}$: the word `blob`, `tree`, `commit` or `tag`.
- $\text{size}$: the length of the content in bytes, written as a decimal number.
- $\texttt{\textbackslash 0}$: the zero byte that separates the header from the content.
- $\|$: joining byte sequences end to end.
- SHA-1: a 160-bit (40 hexadecimal characters) cryptographic hash function. Current Git versions also support repositories that use SHA-256.

**Worked example.** A file whose content is "merhaba" (hello in Turkish) followed by a newline is 8 bytes. Git builds the sequence to hash as `blob 8\0merhaba\n` and its SHA-1 digest is `e995d8e1c89654fd0a6453c2da61fb6e9da262e6`. This value, computed by hand in Python, is the same as the one `git hash-object` gives (we check it in the code below). The same content gets the same id whatever file name, directory or computer it is saved under; that is why Git never stores the same content twice.

The most important consequence of this design is that history cannot be changed. A commit contains the id of its tree and of its parent; the tree contains the ids of its blobs. If a single byte in a single file changes, the blob's id changes, so does the content and therefore the id of the tree that contains it, so does the commit's id, and so do the ids of every commit after it. This structure is called a **Merkle tree**, or more generally a hash-linked data structure. Knowing one commit id is enough to verify the content of the whole project history up to that point.

### Why do ids not collide?

If two different contents got the same hash, Git would confuse them. With a 160-bit hash that behaves randomly, the probability of at least one collision among $n$ different objects comes from the **birthday problem**. With $N = 2^{160}$ possible values, the probability that $n$ objects are all different is $\prod_{i=0}^{n-1}(1 - i/N) \approx e^{-n^2/(2N)}$, so:

$$P(\text{collision}) \approx 1 - e^{-n^2/(2N)} \approx \frac{n^2}{2^{161}}$$

**Terms:**
- $n$: the number of objects in the repository.
- $N = 2^{160}$: the number of possible SHA-1 outputs.
- The last approximation comes from $1 - e^{-x} \approx x$ when the probability is small.

**Worked example.** Even in a giant repository of a billion ($10^9$) objects the probability is $10^{18} / 2^{161} \approx 3.4 \times 10^{-31}$; with a trillion objects it is $3.4 \times 10^{-25}$. A 50% chance of collision would need about $\sqrt{2 \ln 2 \cdot 2^{160}} \approx 1.4 \times 10^{24}$ objects. An accidental collision is impossible in practice. The deliberate collision attack on SHA-1 demonstrated in 2017 (SHAttered) is a different threat; that is why Git uses a hardened SHA-1 that detects the attack patterns and supports moving to SHA-256.

**In short:** Git stores files, directories and commits as objects named by the SHA-1 digest of their content; because the hashes are chained, changing a single byte changes every later id, and an accidental id collision is impossible in practice.

## Three areas: working tree, index and repository

In Git a change passes through three areas before it enters permanent history:

- The **working tree** is the files you see and edit on disk.
- The **index (staging area)** is the draft of what the next commit will look like. `git add` saves the current content of a file as a blob and writes it into the index.
- The **repository** is the objects and references in the `.git` directory. `git commit` builds a tree and a commit object from the draft in the index.

The index looks unnecessary to beginners but is useful: it lets you put only one of two unrelated changes in a file into a commit (with `git add -p`), or pick out of many changed files only those that make up one logical change. A good commit contains one logical change, and its message says what was done and why.

A **reference (ref)** is a readable name for a commit id. A **branch** is a reference that moves forward as new commits are added; technically it is a 41-byte text file under `.git/refs/heads/`. That is why creating a branch is almost free in Git: no file is copied, only a new label is written. **HEAD** is a special reference that shows which branch you are working on; it usually points to a branch name. When HEAD points directly to a commit instead of a branch it is called a **detached HEAD**; commits made in this state belong to no branch and can be lost unless a branch is created.

**In short:** changes move from the working tree to the index with `git add` and to the repository with `git commit`; branches are light labels pointing at commits, and HEAD shows the branch currently attached.

## The commit graph and the common ancestor

Because each commit points to one or more parent commits, all commits form a **directed acyclic graph (DAG)**. The graph is acyclic because a commit's id depends on its parents' ids, and a commit cannot point to a commit created after it as its parent. The first commit has no parent, ordinary commits have one, and merge commits have two or more. "A branch's history" means all the commits reachable from the branch's tip by following parent arrows.

The **common ancestor (merge base)** of two branches is the commit reachable from both branch tips that is not an ancestor of any other commit in that set, that is, the one closest to the tips. In graph theory it is called the **lowest common ancestor** of the two nodes. The "ahead 2, behind 3" information of `git status` is also computed from these sets:

$$\text{ahead}(A, B) = \big|\, \text{Anc}(A) \setminus \text{Anc}(B) \,\big|, \qquad \text{behind}(A, B) = \big|\, \text{Anc}(B) \setminus \text{Anc}(A) \,\big|$$

**Terms:**
- $\text{Anc}(A)$: the set of all commits reachable from the tip of branch $A$ (the tip included).
- $\setminus$: set difference; the commits in $A$ but not in $B$.
- $|\cdot|$: the number of elements in a set.

**Worked example.** Branch `main` is made of commits a → b → c → f and branch `feature` of a → b → d → e. $\text{Anc}(\text{main}) = \{a, b, c, f\}$ and $\text{Anc}(\text{feature}) = \{a, b, d, e\}$. The common ancestors are $a$ and $b$; since $b$ is a descendant of $a$, the merge base is $b$. `main` is 2 commits ahead of `feature` ($c$, $f$) and 2 commits behind ($d$, $e$). This is exactly the starting state of the simulation.

**In short:** commits form a directed acyclic graph through their parent arrows; the merge base of two branches is the graph's lowest common ancestor, and the ahead/behind counts come from differences of ancestor sets.

## Merging: fast-forward and three-way merge

A **merge** brings another branch's changes into the current branch. There are two cases. If the tip of the current branch lies in the other branch's history, that is, the current branch never diverged and has only fallen behind, Git makes no new commit but moves the branch label forward; this is called a **fast-forward**. If the two branches have diverged, Git does a **three-way merge**: it compares the common ancestor, the tip of the current branch and the tip of the other branch.

The rule of the three-way merge is simple for each region. Call the state in the common ancestor $T$, the state in our branch $B$ and the state in the other branch $D$:

$$\text{result} = \begin{cases} D & B = T \;\text{(only they changed it)} \\ B & D = T \;\text{(only we changed it)} \\ B & B = D \;\text{(we both made the same change)} \\ \text{conflict} & \text{otherwise} \end{cases}$$

**Terms:**
- $T$: the text region in the common ancestor (the base).
- $B$: the same region in the current branch (ours).
- $D$: the same region in the branch being merged (theirs).
- Conflict: both sides changed the same region differently, and only a person can decide which is right.

Without the common ancestor this decision could not be made: comparing only the two tips, it is impossible to tell whether a line was "changed" in one or "stayed as it was" in the other. What makes the three-way merge possible is that the common ancestor shows the "unchanged" state.

**Worked example.** The state of a model configuration file in the common ancestor is `lr=0.1, depth=3, trees=100, metric=auc, seed=42`. Branch `main` set the learning rate to `lr=0.05` and branch `experiment` set `seed=7`. On the `lr` line $D = T$, so our value (0.05) is taken; on the `seed` line $B = T$, so theirs (7) is taken, and the result is `lr=0.05, …, seed=7` without conflict. Git records this merge as a merge commit with two parents. Now let both branches change the `depth` line differently: one to 4, the other to 5. On this line $B \neq T$, $D \neq T$ and $B \neq D$; Git writes both versions into the file with the markers `<<<<<<< HEAD`, `=======`, `>>>>>>>` and stops the merge. Because Git merges by blocks of changed lines (hunks) rather than by individual lines, two adjacent lines changed separately in the two branches also count as a conflict.

Resolving a conflict means editing the file to the correct state, deleting the markers, marking the file with `git add` and finishing the merge with `git commit` (or `git merge --continue`). To give up, `git merge --abort` returns to the state before the merge.

**In short:** if the branch has only fallen behind, merge moves the label forward (fast-forward); if the branches diverged, the common ancestor, our tip and their tip are compared region by region, regions changed by only one side are taken automatically and regions changed differently by both sides are left to a person as a conflict.

## Rebase: reapplying commits

A **rebase** reapplies, in order, the commits of a branch made after the common ancestor on top of another branch's tip. The result is a linear history, as if the work had started from the latest state of the other branch. Rebase does not move the old commits; it **creates new ones**: each reapplied commit has a different parent, so its content and therefore its id are different. The old commits are pointed to by no branch and are cleaned up after a while.

This gives the golden rule of rebase: **do not rebase commits you have shared with others.** If someone has built on the old commits, your copies with new ids do not match their history; the same changes appear twice and conflicts arise. Rebase is ideal for moving a feature branch that exists only on your machine onto the latest `main` and cleaning up its history before you push. `git rebase -i` (interactive rebase) is used to combine (squash), reorder, reword or drop commits.

| | Merge | Rebase |
|---|---|---|
| History | Kept as it is, a commit with two parents is added | Becomes linear, commits are copied with new ids |
| On shared branches | Safe | Dangerous; it breaks other people's history |
| Conflicts | Resolved once, during the merge | Can arise separately for each reapplied commit |
| Readability | Shows the real order of work, but branching can get busy | An easy single line, but it hides the real order |

**In short:** rebase reapplies commits onto a new base and produces copies with new ids; it makes history linear and clean but must not be used on shared commits.

## Undoing: reset, revert and restore

"Undoing" in Git can mean three different things, each with its own command.

**`git restore`** returns a file in the working tree or the index to another state (by default the last commit or the index); it does not touch history. It is used for "throw away my unsaved changes in this file" or "unstage this file" (`--staged`).

**`git reset`** moves the current branch's label to another commit. Its option decides whether the index and the working tree are also updated to that commit:

| Option | Branch label | Index | Working tree | Typical use |
|---|---|---|---|---|
| `--soft` | moved | unchanged | unchanged | Gather the last commits again into a single commit |
| `--mixed` (default) | moved | back to the commit | unchanged | Undo a commit but keep the changes unstaged |
| `--hard` | moved | back to the commit | back to the commit | Throw away all local changes (careful: unsaved work is lost) |

Reset rewrites history: the commits pulled back are pointed to by no branch. They are not deleted; the **reflog** is the local record of every commit HEAD and branches pointed to in the last 90 days, and a commit found with `git reflog` can be brought back with `git reset --hard <id>`.

**`git revert`** adds a **new commit** that reverses the changes of a given commit. History is not changed, only extended; that is why revert is the safe way to undo a wrong commit on a branch shared with others.

**In short:** restore changes files, reset pulls the branch label (and optionally the index and working tree) back and rewrites history, revert adds a new commit that undoes; use revert on shared branches and reset for local fixes, and find lost commits with the reflog.

## Remotes and the pull request flow

A **remote** is a copy of the same project elsewhere, usually on a server such as GitHub; its default name is `origin`. Because Git is distributed, the local and remote repositories are equals, and synchronisation is done with explicit commands:

- **`git fetch`** downloads new commits from the remote and updates **remote-tracking branches** such as `origin/main`; it does not touch your branches or your working tree.
- **`git pull`** is a fetch followed by a merge (or, with `--rebase`, a rebase): it brings the remote changes into your current branch.
- **`git push`** sends your local commits to the remote and moves the remote branch label forward. If the remote branch contains commits you do not know about, the push is rejected (non-fast-forward); you need to pull first. `--force` skips this check and can delete other people's commits; if it is really needed, use the safer `--force-with-lease`.

The most common setup in teamwork is the **pull request (PR) flow**: each piece of work is done on a short-lived branch created from `main`, the branch is pushed to the remote, a pull request is opened on GitHub, automated tests (CI) run, a teammate reviews the code, and after approval the branch is merged into `main`.

```mermaid
flowchart LR
    A[git switch -c feature] --> B[commits]
    B --> C[git push -u origin feature]
    C --> D[Pull request]
    D --> E{Tests and review}
    E -->|fix| B
    E -->|approved| F[merge into main]
    F --> G[git switch main and git pull]
```

**In short:** fetch only downloads remote changes, pull downloads and merges them, push sends local commits and is rejected if the remote branch is ahead; teams work with short-lived branches, pull requests, automated tests and code review.

## Git in data science: .gitignore, notebooks and large files

**`.gitignore`** is a file listing patterns of files and directories Git should not track. In data science projects these are usually left out: data files (`data/`, `*.csv`, `*.parquet`), trained models (`*.pkl`, `models/`), virtual environments (`.venv/`), caches (`__pycache__/`, `.ipynb_checkpoints/`) and above all secrets (`.env`, credential files). Adding a file to `.gitignore` after it has been committed once does not remove it from history; if a secret key was pushed by mistake, the key itself must be revoked and replaced at once, because its copy in history is public.

**Notebooks** are JSON files and store, besides the code, the outputs, images of plots and execution counters. So two small code changes produce diffs of hundreds of lines, merge conflicts become unreadable and the repository bloats. **nbstripout** is a Git filter that automatically clears outputs when notebooks are committed; **jupytext** pairs a notebook with a plain Python file and makes diffs readable.

**Large files** do not suit Git, because every version is stored in full in the repository and downloaded with every clone. **Git LFS (Large File Storage)** keeps large files on a separate server and puts only a small pointer file (the file's hash and size) into the repository. **DVC (Data Version Control)** extends the same idea for data science: it keeps data and model files in cloud storage, puts small `.dvc` metadata files into Git, defines data preparation and training steps as a pipeline and records which model was produced with which version of code and data. This is the foundation of the reproducibility principle of [MLOps](#mlops).

**In short:** data, models, environments and secrets are left out with `.gitignore`; notebook outputs are cleared with nbstripout, and large files are versioned through pointers with Git LFS or DVC.

## Command guide

The table below summarises the commands most needed in daily use, what they do, when they are used, and a short example with common options.

| Command | What it does | When to use it | Common options and example |
|---|---|---|---|
| `git init` | Creates an empty repository (`.git`) in the current directory | When starting version control for a new project | `git init -b main` (names the first branch) |
| `git clone` | Copies a whole remote repository (with all its history) and connects it as `origin` | When starting work on an existing project | `git clone <url>`; `--depth 1` for only the latest state of a large repository |
| `git status` | Shows the current branch, changed, staged and untracked files, and ahead/behind status against the remote branch | Before every commit and whenever you are unsure | `git status -s` (short format) |
| `git add` | Adds the current content of files to the index (the draft of the next commit) | When choosing the changes that go into a commit | `git add data.py`, `git add -p` (pick changes piece by piece) |
| `git commit` | Creates a new commit from the draft in the index | When a logical change is complete | `git commit -m "message"`, `--amend` (fixes the last commit and changes its id) |
| `git push` | Sends local commits to the remote | To share or back up your work | `git push -u origin feature` (sets up tracking on the first push) |
| `git pull` | Downloads the remote branch and brings it into the current branch (fetch + merge or rebase) | To get other people's changes | `git pull --rebase` (avoids needless merge commits) |
| `git fetch` | Downloads what is new on the remote and updates only the `origin/...` branches | To look at what changed without touching anything | `git fetch --prune` (cleans up branches deleted on the remote) |
| `git branch` | Lists, creates or deletes branches | To see or manage branches | `git branch -a`, `git branch -d old-branch` |
| `git switch` | Moves to another branch, or creates a new branch and moves to it | To change the branch you work on | `git switch main`, `git switch -c new-feature` |
| `git checkout` | The older all-purpose command: switches branches and restores files | In older docs and scripts; newer use prefers switch and restore | `git checkout -b new-feature` |
| `git merge` | Merges another branch into the current branch | When bringing a feature into the main branch | `git merge feature`, `--no-ff` (makes a merge commit even when fast-forward is possible), `--abort` |
| `git rebase` | Reapplies the current branch's commits on top of another branch's tip | To update and tidy a local branch before pushing | `git rebase main`, `git rebase -i HEAD~3`, `--continue`, `--abort` |
| `git stash` | Puts unsaved changes aside temporarily and cleans the working tree | When you must leave half-done work to switch branches urgently | `git stash push -m "half done"`, `git stash pop` |
| `git log` | Shows the commit history | For "who changed what and when" | `git log --oneline --graph --all`, `git log -p file.py` |
| `git diff` | Shows the differences between two states line by line | To see what changed before committing | `git diff` (working tree–index), `git diff --staged` (index–last commit), `git diff main..feature` |
| `git reset` | Moves the branch label to another commit; depending on the option also changes the index and working tree | To undo local commits not yet shared | `git reset --soft HEAD~1`, `git reset --hard origin/main` |
| `git revert` | Adds a new commit that reverses a commit | To undo a wrong commit on a shared branch | `git revert <id>`, `-m 1` for a merge commit |
| `git restore` | Returns files in the working tree or the index to another state | To throw away unsaved changes or unstage files | `git restore data.py`, `git restore --staged data.py` |
| `git tag` | Gives a permanent name to a commit | When releasing versions (for example the code of model v1.2) | `git tag -a v1.2 -m "message"`, `git push origin v1.2` |
| `git remote` | Lists and manages connections to remotes | When connecting a repository to a new server | `git remote -v`, `git remote add origin <url>` |
| `git cherry-pick` | Applies the change of a single commit from another branch to the current branch as a new commit | To take just one fix rather than a whole branch | `git cherry-pick <id>` |

**In short:** the daily flow is status, add, commit, pull and push; branches are handled with switch, combining with merge or rebase, undoing with restore, reset or revert, and log and diff are the main tools for inspecting history.

## Similar commands compared

| Comparison | Difference | Which one when? |
|---|---|---|
| `fetch` and `pull` | fetch only downloads and updates remote-tracking branches; pull also merges or rebases into the current branch | Fetch and `git log main..origin/main` if you want to see what is coming first; pull if you trust it |
| `merge` and `rebase` | merge keeps history and adds a merge commit; rebase reapplies commits with new ids | Merge on shared branches; rebase when updating a branch only you have |
| `reset`, `revert` and `restore` | reset moves the branch label and rewrites history; revert adds a new reversing commit; restore changes only files | Reset for local commits, revert for shared commits, restore for uncommitted file changes |
| `checkout` and `switch` | checkout both switches branches and restores files; Git 2.23 split these two jobs into switch and restore | In new use, switch for branches, restore for files |

**In short:** fetch is a safe look and pull is a look plus a merge; merge keeps history and rebase rewrites it; reset changes the past, revert adds to the future and restore changes files; switch and restore split checkout's two jobs.

## Where do sources disagree?

| Topic | Difference | What to do |
|---|---|---|
| Merge or rebase | Some teams always want rebase for a linear history, others always merge to keep the real history | Follow the team's rule; never rebase shared commits |
| Default of `git pull` | Older Git versions merge on pull; current versions ask you to choose the behaviour (`pull.rebase`) explicitly when branches have diverged | Set the behaviour explicitly with `git config pull.rebase true` or `false` |
| Branching strategy | Git Flow recommends long-lived develop and release branches; trunk-based development recommends short-lived branches merged often into the main branch | Short-lived branches are simpler for teams that release continuously and for data science projects |
| Versioning notebooks | Some guides recommend committing with outputs (so results are visible), others always clearing outputs | Clear outputs in the code repository; keep results in a report or experiment tracker |
| Large files | Git LFS gives file-level versioning; DVC focuses on versioning data and pipelines | LFS for large binary files only, DVC to tie data and model versions to code |

**In short:** sources disagree on merge versus rebase, pull's default, branching strategy, notebook outputs and large-file tools; the common principle is not to rewrite shared history and to configure behaviour explicitly.

## Simulation: the commit graph

The simulation has a small project with two branches: `main` and `feature` diverged from a common commit and each moved two commits ahead. With the buttons you can add commits, create branches, switch between them, merge and rebase, and undo with reset and revert. After each action the matching git command and an explanation of what happened appear below the graph.

<!-- sim -->

A few things worth trying:

- At the start, `main` is 2 commits ahead of `feature` and 2 behind; the common ancestor is marked with an orange ring. Merging creates a purple merge commit with two parents, and `main` is now 3 commits ahead and 0 behind.
- Starting over and rebasing adds `main`'s two commits (`c` and `f`) on top of `feature`'s tip as new copies marked with ′; the old two commits turn light grey and the number of orphaned commits becomes 2.
- After the rebase, switching to `feature` and merging `main` is a fast-forward: the label moves forward, no new commit is made and both branches point to the same commit.
- After a merge, `reset --hard HEAD~1` leaves the merge commit orphaned; `revert HEAD` instead keeps history and adds a new commit.

**In short:** merge keeps history by adding a commit with two parents, rebase copies commits with new ids and leaves the old ones orphaned, reset pulls the label back and revert adds a new commit.

## With Python

The code below runs real `git` commands in a temporary directory and needs no internet. Because the author name and date are fixed, commit ids come out the same on every run. The code first computes the id of a blob and of a commit by hand and compares them with Git's, then runs a conflict-free three-way merge on distant lines, a conflict on the same line, a revert, a reset and a rebase, and finally computes the birthday bound.

```python
import hashlib, os, subprocess, tempfile, zlib

# 1) Git is a content-addressable store: an object's id is the SHA-1 digest of its content
content = b"merhaba\n"
with_header = b"blob " + str(len(content)).encode() + b"\0" + content
print("blob id by hand   :", hashlib.sha1(with_header).hexdigest())

env = dict(os.environ, GIT_AUTHOR_NAME="Example Person", GIT_AUTHOR_EMAIL="person@example.com",
           GIT_COMMITTER_NAME="Example Person", GIT_COMMITTER_EMAIL="person@example.com",
           GIT_AUTHOR_DATE="2026-12-21T10:00:00+0300", GIT_COMMITTER_DATE="2026-12-21T10:00:00+0300")
d = tempfile.mkdtemp()
def git(*args, stdin=None):
    r = subprocess.run(["git", *args], cwd=d, env=env, input=stdin, capture_output=True, text=True)
    return (r.stdout + r.stderr).strip()

git("init", "-q", "-b", "main")
print("git hash-object   :", git("hash-object", "--stdin", stdin="merhaba\n"))

# 2) A commit = tree id + parents + author information + message; its id is also a SHA-1
def write(name, text):
    with open(os.path.join(d, name), "w") as f: f.write(text)
def read(name): return open(os.path.join(d, name)).read().replace("\n", " ")
write("config.txt", "lr=0.1\ndepth=3\ntrees=100\nmetric=auc\nseed=42\n")
git("add", "config.txt"); git("commit", "-q", "-m", "initial settings")
raw = git("cat-file", "commit", "HEAD") + "\n"
by_hand = hashlib.sha1(f"commit {len(raw.encode())}\0".encode() + raw.encode()).hexdigest()
print("commit content    :", raw.split("\n")[0][:20], "... |", raw.split("\n")[1][:30], "...")
print("commit id by hand == git:", by_hand == git("rev-parse", "HEAD"))

# 3) Two branches change lines far apart: the three-way merge finishes without conflict
git("switch", "-q", "-c", "experiment")
write("config.txt", "lr=0.1\ndepth=3\ntrees=100\nmetric=auc\nseed=7\n"); git("commit", "-qam", "seed 7")
git("switch", "-q", "main")
write("config.txt", "lr=0.05\ndepth=3\ntrees=100\nmetric=auc\nseed=42\n"); git("commit", "-qam", "lr 0.05")
print("merge-base        :", git("merge-base", "main", "experiment") == git("rev-list", "--max-parents=0", "HEAD"))
git("merge", "-q", "--no-edit", "experiment")
print("merged file       :", read("config.txt"), "| number of parents:", len(git("log", "-1", "--format=%P").split()))

# 4) If adjacent lines or the same line change, there is a conflict
git("switch", "-q", "-c", "fast"); write("config.txt", "lr=0.05\ndepth=5\ntrees=100\nmetric=auc\nseed=7\n"); git("commit", "-qam", "depth 5")
git("switch", "-q", "main");       write("config.txt", "lr=0.05\ndepth=4\ntrees=100\nmetric=auc\nseed=7\n"); git("commit", "-qam", "depth 4")
print(git("merge", "fast").splitlines()[1])
print("conflicted file   :", read("config.txt"))
git("merge", "--abort")

# 5) revert adds a new commit to history, reset pulls the branch label back
before = git("rev-list", "--count", "HEAD")
git("revert", "--no-edit", "HEAD")
print("revert: commit count", before, "->", git("rev-list", "--count", "HEAD"), "| file:", read("config.txt"))
git("reset", "-q", "--hard", "HEAD~1")
print("reset --hard HEAD~1: commit count", git("rev-list", "--count", "HEAD"), "| reflog:", git("reflog", "-1").split(":")[1].strip())

# 6) Rebase reapplies commits with new ids
old = git("rev-parse", "--short", "fast")
git("switch", "-q", "fast"); git("rebase", "-q", "-X", "theirs", "main")
print("tip of fast: before rebase", old, "after", git("rev-parse", "--short", "HEAD"),
      "| is its parent main:", git("rev-parse", "HEAD~1") == git("rev-parse", "main"))

# 7) Chance of a collision: at least one match among n random 160-bit ids ≈ n^2 / 2^161
for n in [10**6, 10**9, 10**12]:
    print(f"n = {n:.0e}: probability ≈ {n * n / 2**161:.1e}")
```

Output:

```
blob id by hand   : e995d8e1c89654fd0a6453c2da61fb6e9da262e6
git hash-object   : e995d8e1c89654fd0a6453c2da61fb6e9da262e6
commit content    : tree 0261a687012026f ... | author Example Person <person@ ...
commit id by hand == git: True
merge-base        : True
merged file       : lr=0.05 depth=3 trees=100 metric=auc seed=7  | number of parents: 2
CONFLICT (content): Merge conflict in config.txt
conflicted file   : lr=0.05 <<<<<<< HEAD depth=4 ======= depth=5 >>>>>>> fast trees=100 metric=auc seed=7 
revert: commit count 5 -> 6 | file: lr=0.05 depth=3 trees=100 metric=auc seed=7 
reset --hard HEAD~1: commit count 5 | reflog: reset
tip of fast: before rebase a42c261 after 59caabb | is its parent main: True
n = 1e+06: probability ≈ 3.4e-37
n = 1e+09: probability ≈ 3.4e-31
n = 1e+12: probability ≈ 3.4e-25
```

The output confirms the model in the text step by step. The blob and commit ids computed by hand are exactly the same as Git's, so Git's ids really are SHA-1 digests of the content. Two branches changing distant lines merge without conflict and the merge commit has two parents; branches changing the same line produce conflict markers. Revert raises the commit count from 5 to 6 and returns the file to its earlier state; reset brings the count back to 5, and this move is recorded in the reflog. Rebase rebuilds the tip of the `fast` branch with a new id (59caabb instead of a42c261), and the new commit's parent is now `main`.

**In short:** the code checks Git's content-addressed ids, the conflicting and conflict-free outcomes of the three-way merge, and the effect of revert, reset and rebase on history in a real repository.

## Common problems and how to fix them

- **Push rejected ("non-fast-forward").** The remote branch has commits you have not fetched. Get them with `git pull --rebase` so your commits sit on top, resolve any conflicts and push again. Do not use `--force`; if you must, use `--force-with-lease`.
- **A merge produced a conflict.** `git status` lists the conflicting files. In each file read the two versions between the markers, write the correct result, delete the markers, mark it with `git add` and continue with `git commit` or `git rebase --continue`. To give up, `--abort`.
- **I committed to the wrong branch.** Note the commit's id, switch to the right branch and take it with `git cherry-pick <id>`, and remove it from the wrong branch with `git reset --hard HEAD~1` (if the commit was not shared).
- **I lost a commit or a branch.** `git reflog` lists every commit HEAD recently pointed to; find the lost commit and attach it to a new branch with `git switch -c rescue <id>`.
- **I committed a secret key.** First revoke the key with the service provider and create a new one, because its copy in history is now exposed. Then add the file to `.gitignore`; if it must be removed from history, use a tool such as `git filter-repo` and tell the team.
- **The repository bloated with large data or model files.** Add the files to `.gitignore` and move them to Git LFS or DVC; removing large files already in history again requires rewriting history.
- **Notebook diffs are unreadable and conflict all the time.** Clear outputs automatically before committing with nbstripout, version the notebook's Python pair with jupytext, and move long code out of notebooks into modules.
- **Detached HEAD warning.** You switched directly to a commit or tag. If you are only looking, that is fine; if you will make changes, create a branch from that point with `git switch -c new-branch`.

**In short:** pull --rebase fixes a rejected push, careful editing fixes conflicts, cherry-pick and reset fix a wrong branch, the reflog recovers lost commits, revoking and history cleanup handle a leaked key, LFS or DVC handle large files, and nbstripout and jupytext handle notebook problems.

## Test yourself

<details><summary>1. Two files with the same content sit in different directories under different names. How many blobs does Git store for them? Why?</summary>

One blob. A blob's id is computed only from its type, size and content; the file name and location are kept not in the blob but in the tree objects pointing to it. The same content gives the same id, so it is stored once.
</details>

<details><summary>2. If you change a single character in a file from three commits ago and rewrite history, which ids change?</summary>

The file's blob, every tree that contains it, that commit and every commit after it. Because each commit contains its parent's id, the change propagates forward along the chain.
</details>

<details><summary>3. If `main` is a → b → c and `feature` is a → b → d → e → f, what is the merge base? How many commits is `main` ahead and behind, and what does `git merge feature` do?</summary>

The merge base is b. main is 1 commit (c) ahead and 3 commits (d, e, f) behind. Because the branches diverged there is no fast-forward; Git does a three-way merge comparing b, c and f and creates a merge commit with two parents (c and f).
</details>

<details><summary>4. In the common ancestor a line is `epoch=10`. Our branch has `epoch=20`, the other branch `epoch=10`. What is the merge result? What if the other branch had `epoch=30`?</summary>

In the first case only we changed it ($D = T$), and the result is `epoch=20`. In the second case both sides changed the same line differently ($B \neq T$, $D \neq T$, $B \neq D$), so there is a conflict and the decision is left to a person.
</details>

<details><summary>5. How do you undo a wrong commit on the `main` branch you share with teammates? Why not reset?</summary>

Add a new commit that reverses the commit's changes with `git revert <id>` and push it. Reset rewrites history; your teammates' copies still contain the removed commit, it comes back on their next pull, or their pushes are rejected.
</details>

<details><summary>6. What is the difference between `git fetch` and `git pull`? Which one changes your working tree?</summary>

fetch only downloads new commits from the remote and updates remote-tracking branches such as `origin/main`; it does not touch your branches or files. pull, after fetching, merges or rebases into the current branch and changes the working tree.
</details>

<details><summary>7. If a repository had $10^{10}$ objects, roughly what would the probability of an accidental SHA-1 collision be?</summary>

$n^2 / 2^{161} = 10^{20} / 2^{161} \approx 3.4 \times 10^{-29}$. In practice zero.
</details>
