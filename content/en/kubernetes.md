## Why does this topic matter?

On the [Docker](#docker) page we packaged an application as a container. Running one container on one machine is easy. But in a real system:

- 8 copies of a prediction API, 3 Airflow workers, a few Spark jobs and a monitoring service run spread over **dozens of machines**.
- If a container crashes, **who restarts it**?
- If a machine goes down, **where do its containers move**?
- When traffic grows, **who adds more copies**?
- **How do you release** a new version without downtime?

**Kubernetes** (**K8s** for short) is a **container orchestration** system that runs, watches and manages containers on a cluster of many machines. Today most container-based systems run on Kubernetes.

> **In real life:** Think of the container terminal at a big port. Ships keep bringing containers; the terminal management puts each one in a free, suitable spot, spreads the work to the other cranes if one breaks, and brings in extra cranes on busy days. Kubernetes is that terminal management for software containers: you say "run 5 copies of this application"; it decides which machine each runs on, replaces broken ones and spreads the load.

## 1. The core idea: desired state and the control loop

You tell Kubernetes **what you want**, not **what to do**: "run 3 copies of the prediction API, each with 1 CPU and 2 GB of memory." This is the same declarative approach as in [Terraform](#terraform), with one difference: Kubernetes does it **continuously**.

Every component has a **control loop**:

1. Read the desired state (3 copies).
2. Observe the actual state (2 copies are running; one crashed).
3. Close the gap (start one more copy).
4. Go back to step 1.

This loop runs many times per second. That's why in Kubernetes a crashed container is usually replaced within seconds; this is called **self-healing**.

## 2. Architecture

| part | where | job |
|---|---|---|
| **API server** | control plane | the gateway everything passes through; `kubectl` commands go here |
| **etcd** | control plane | the database holding the cluster's desired and actual state |
| **scheduler** | control plane | decides which node a new pod runs on |
| **controller manager** | control plane | runs the control loops (such as keeping the pod count) |
| **kubelet** | every node | starts and watches the pods on its node and reports their state |
| **container runtime** | every node | actually runs the containers (containerd) |
| **kube-proxy** | every node | routes traffic for Services to the right pods |

A **node** is a machine in the cluster (virtual or physical). With managed Kubernetes services (AWS EKS, Google GKE, Azure AKS), the provider runs the control plane; you deal only with nodes and your applications.

## 3. Core objects

| object | what it's for |
|---|---|
| **Pod** | the smallest unit: one or a few containers sharing an IP and disk. Temporary. |
| **Deployment** | says "run N copies of this image"; rolls out new versions without downtime |
| **ReplicaSet** | under a Deployment, keeps the pod count constant |
| **Service** | gives a group of pods a stable name and address and spreads traffic across them |
| **Ingress** | routes HTTP traffic from outside to Services by path and domain |
| **ConfigMap, Secret** | keep configuration and passwords outside the image |
| **Namespace** | splits the cluster into logical sections (per team or environment) |
| **Job, CronJob** | work that runs once or on a schedule and finishes (nightly training, data processing) |
| **StatefulSet, PersistentVolume** | applications with persistent disks and fixed identities (databases, Kafka) |

<!-- fig:k8sobjects -->

Objects are defined in YAML:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: predict-api
spec:
  replicas: 3
  selector:
    matchLabels: { app: predict }
  template:
    metadata:
      labels: { app: predict }
    spec:
      containers:
        - name: api
          image: registry.company.com/predict-api:1.4.2
          ports: [{ containerPort: 8000 }]
          resources:
            requests: { cpu: "1", memory: "2Gi" }     # guaranteed, used for placement
            limits:   { cpu: "2", memory: "2Gi" }     # the most it may use
          readinessProbe:                              # ready to receive traffic?
            httpGet: { path: /ready, port: 8000 }
          livenessProbe:                               # still alive? if not, restart
            httpGet: { path: /health, port: 8000 }
            initialDelaySeconds: 20
---
apiVersion: v1
kind: Service
metadata:
  name: predict-svc
spec:
  selector: { app: predict }
  ports: [{ port: 80, targetPort: 8000 }]
```

It's applied with `kubectl apply -f predict.yaml`. Kubernetes starts 3 pods and spreads requests to the `predict-svc` address over them.

## 4. Resources: requests and limits

- **requests:** the resources a pod is **guaranteed**. The scheduler places a pod on a node with at least that much free.
- **limits:** the **most** a pod may use. A pod over its CPU limit is slowed down (throttling); a pod over its memory limit is **killed** (`OOMKilled`).

**By hand:** each node has 4 CPUs, of which 0.5 is reserved for system components: **3.5 CPUs** usable. If pods request 1 CPU, 3 fit on a node (3 × 1 = 3 ≤ 3.5; 4 pods would need 4). If they requested 1.5 CPUs, 2 would fit (3 CPUs), leaving 0.5 idle. For 10 pods you'd need ⌈10 / 3⌉ = **4 nodes** at 1 CPU each, or ⌈10 / 2⌉ = **5 nodes** at 1.5 CPUs. Matching requests to real usage directly affects cost (see [FinOps](#finops)).

## 5. Scaling and self-healing

### Horizontal Pod Autoscaler (HPA)

The HPA watches the pods' average CPU utilisation (or another metric, such as requests) and adjusts the number of copies towards a target:

> desired replicas = round up( current replicas × current utilisation / target utilisation )

**By hand:** 4 pods run at 90% CPU, and the target is 60%. Desired = ⌈4 × 90 / 60⌉ = ⌈6⌉ = **6 pods**. If load falls and utilisation drops to 30%: ⌈6 × 30 / 60⌉ = **3 pods**.

- **Cluster autoscaler:** if the pods the HPA wants don't fit on the nodes ("Pending"), it adds new nodes to the cluster; if nodes sit idle for a long time, it removes them.
- **Vertical Pod Autoscaler (VPA):** adjusts each pod's requests to its real usage.

### Self-healing

- If a container crashes, the kubelet **restarts** it.
- If the `livenessProbe` fails (the app has frozen but the process is still running), the container is restarted.
- If the `readinessProbe` fails, the pod is **taken out of traffic** but not killed; for example, while the model file is still loading.
- If a **node crashes**, its pods are placed on other nodes.

In the simulation below, try the load, the HPA target and a node crash.

<!-- sim:k8slab -->

### Updates without downtime (rolling update)

When a Deployment's image changes, Kubernetes replaces pods **one after another**: it starts a new pod first and, once it's ready (readiness), shuts down an old one. The `maxSurge` (at most how many extra pods at once) and `maxUnavailable` (at most how many pods missing at once) settings balance speed and safety. If something goes wrong, `kubectl rollout undo` goes back to the previous version. For canary and blue-green, see [CI/CD](#ci-cd).

## 6. When to use Kubernetes, and when not

Kubernetes is powerful but hard to learn and to run. For a small team with a few services, serverless container services such as **Cloud Run, AWS Fargate or Azure Container Apps** are often enough: you hand over the container and the provider does the scaling. Kubernetes shows its value with many services, GPU-based ML workloads, complex networking and security rules, or portability across clouds.

## Where does this show up in ML and data engineering?

| topic | where it is used |
|---|---|
| Deployment + HPA | scaling prediction APIs with the load |
| GPU nodes | separate GPU node groups for training and serving large models |
| Job and CronJob | nightly retraining, batch scoring |
| KServe, Seldon | serving models on Kubernetes in a standard way, with canaries |
| Kubeflow, Ray | ML pipelines and distributed training |
| Spark on Kubernetes | running Spark executors as pods (see [Spark](#spark)) |
| Airflow KubernetesExecutor | running each Airflow task in its own pod with its own image (see [Orchestration](#orchestration)) |

## Problems: how to detect them and how to fix them

**1. CrashLoopBackOff.**
- *Detect:* `kubectl get pods` shows the pod as `CrashLoopBackOff`; the restart count keeps climbing.
- *Fix:* look at the crashed container's last logs with `kubectl logs <pod> --previous`; it's usually a missing environment variable, an unreachable database or a bad command.
- *Example:* the model file's path was misspelled in a ConfigMap; the app couldn't find the file at start-up and exited. Once the path was fixed, the pods ran.

**2. OOMKilled.**
- *Detect:* the pod status is `OOMKilled`, exit code 137.
- *Fix:* measure real memory use; raise the memory limit or reduce the app's memory use (load the model once, process big data in chunks).
- *Example:* a 3 GB model was being loaded into a pod with a 2 GB limit. The limit was raised to 4 GB.

**3. Pending pods.**
- *Detect:* pods stay `Pending`; `kubectl describe pod` says "Insufficient cpu" or "Insufficient memory".
- *Fix:* a cluster autoscaler; shrink requests to match real usage; add a suitable node group if GPUs are needed.
- *Example:* pods requested 4 CPUs but really used 0.8. Lowering requests to 1 CPU fit 4 times as many pods on the same nodes.

**4. Traffic going to pods that aren't ready.**
- *Detect:* the error rate rises for a few minutes after every deploy.
- *Fix:* define a proper `readinessProbe`: don't report "ready" until the model is loaded and the first prediction can be made.
- *Example:* with no readiness probe, pods started receiving traffic before the model finished loading in 40 seconds. Adding the probe made the errors during deploys disappear.

**5. Missing requests and limits.**
- *Detect:* one pod uses all of a node's CPU and memory, and other apps on the same node slow down or die (a "noisy neighbour").
- *Fix:* give every container requests and limits; set quotas per namespace (ResourceQuota).
- *Example:* a data processing pod with no limits used all 16 GB of a node's memory, and the prediction APIs on the same node were killed.

## In Python

**Listing and scaling pods with the Kubernetes Python client:**

```python
from kubernetes import client, config

config.load_kube_config()                         # inside the cluster: config.load_incluster_config()
core, apps = client.CoreV1Api(), client.AppsV1Api()

for p in core.list_namespaced_pod("ml", label_selector="app=predict").items:
    print(p.metadata.name, p.status.phase, p.spec.node_name)

apps.patch_namespaced_deployment_scale("predict-api", "ml", {"spec": {"replicas": 6}})
```

**Working out the HPA's decision by hand:**

```python
import math

def hpa_desired(current, utilisation, target, min_r=2, max_r=15):
    return max(min_r, min(max_r, math.ceil(current * utilisation / target)))

print(hpa_desired(4, 90, 60))    # 6
print(hpa_desired(6, 30, 60))    # 3
```

**Common kubectl commands:**

```bash
kubectl get pods -n ml                          # list pods
kubectl describe pod predict-api-7d9f -n ml     # why is it Pending, or why did it crash?
kubectl logs predict-api-7d9f -n ml --previous  # logs of the crashed container
kubectl rollout status deployment/predict-api   # how is the update going?
kubectl rollout undo deployment/predict-api     # go back to the previous version
```

## Common mistakes

- **Connecting to pods directly by IP.** Pods are temporary; use a Service.
- **Not setting requests and limits.** Placement and cost become unpredictable.
- **Mixing up readiness and liveness probes.** A strict liveness probe on a slow-starting app keeps killing it before it ever starts.
- **Writing passwords into an image or YAML in plain text.** Use Secrets and a secret manager.
- **Running a database as an ordinary Deployment.** For persistent data use a StatefulSet and a PersistentVolume, or a managed database.
- **Setting up Kubernetes for a small job.** Serverless container services are often enough.

## Test yourself

<details><summary><b>1. 5 pods run at 80% CPU on average, and the HPA target is 50%. How many pods does the HPA want? What happens with a maximum of 6 pods?</b></summary>

⌈5 × 80 / 50⌉ = ⌈8⌉ = **8 pods**. With a maximum of 6, **6 pods** run and utilisation stays above target: 5 × 80 / 6 ≈ 67%.
</details>

<details><summary><b>2. Each node has 7 CPUs and 28 GB of memory usable. A pod requests 2 CPUs and 10 GB of memory. How many pods fit on a node? How many nodes are needed for 9 pods?</b></summary>

By CPU ⌊7 / 2⌋ = 3; by memory ⌊28 / 10⌋ = 2. The smaller one wins: **2 pods**. For 9 pods, ⌈9 / 2⌉ = **5 nodes**. (Memory is the bottleneck; more than a third of the CPU sits idle.)
</details>

<details><summary><b>3. The model file takes 60 seconds to load. During that time the pod shouldn't receive traffic, but it shouldn't be killed either. Which probe do you set, and how?</b></summary>

A **readinessProbe**: the pod gets no traffic until the model is loaded and the `/ready` endpoint returns success. The **livenessProbe** needs an `initialDelaySeconds` of at least 60 seconds (or a **startupProbe**); otherwise Kubernetes thinks the loading app has frozen, restarts it, and the pod never comes up.
</details>
