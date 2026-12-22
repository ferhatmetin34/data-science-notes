## Bu konu neden önemli?

[Docker](#docker) sayfasında bir uygulamayı container olarak paketlemeyi gördük. Tek bir container'ı tek bir makinede çalıştırmak kolaydır. Ama gerçek bir sistemde:

- Tahmin API'sinin 8 kopyası, 3 Airflow worker'ı, birkaç Spark işi ve bir izleme servisi **onlarca makineye** dağılmış çalışır.
- Bir container çökerse onu **kim yeniden başlatır**?
- Bir makine giderse üzerindeki container'lar **nereye taşınır**?
- Trafik artınca kopya sayısını **kim artırır**?
- Yeni sürüm kesinti olmadan **nasıl yayına alınır**?

**Kubernetes** (kısaca **K8s**), container'ları birçok makineden oluşan bir kümede (cluster) çalıştıran, izleyen ve yöneten bir **container orchestration** sistemidir. Bugün container tabanlı sistemlerin büyük kısmı Kubernetes üzerinde çalışır.

> **Gerçek hayatta:** Büyük bir limandaki konteyner terminalini düşün. Gemiler sürekli konteyner getirir; terminal yönetimi her konteyneri boş ve uygun bir yere yerleştirir, vinçlerden biri bozulursa işi diğerlerine dağıtır, yoğun günlerde ek vinç çalıştırır. Kubernetes, yazılım konteynerleri için bu terminal yönetimidir: sen "bu uygulamadan 5 kopya çalışsın" dersin; hangi makinede çalışacağına, bozulanın yerine yenisini koymaya ve yükü dağıtmaya o karar verir.

## 1. Temel fikir: istenen durum ve kontrol döngüsü

Kubernetes'e **ne yapacağını** değil, **ne istediğini** söylersin: "tahmin API'sinden 3 kopya çalışsın, her biri 1 CPU ve 2 GB bellek alsın." Bu, [Terraform](#terraform)'daki bildirimsel yaklaşımın aynısıdır, bir farkla: Kubernetes bunu **sürekli** yapar.

Her bileşenin bir **kontrol döngüsü** (control loop) vardır:

1. İstenen durumu oku (3 kopya).
2. Gerçek durumu gözle (şu an 2 kopya çalışıyor, biri çöktü).
3. Farkı kapat (bir kopya daha başlat).
4. Başa dön.

Bu döngü saniyede birçok kez döner. Bu yüzden Kubernetes'te çöken bir container genelde birkaç saniye içinde yenisiyle değiştirilir; buna **self-healing** (kendi kendini iyileştirme) denir.

## 2. Mimari

| parça | nerede | görevi |
|---|---|---|
| **API server** | control plane | her şeyin geçtiği kapı; `kubectl` komutları buraya gider |
| **etcd** | control plane | kümenin istenen ve gerçek durumunun saklandığı veritabanı |
| **scheduler** | control plane | yeni bir pod'un hangi node'da çalışacağına karar verir |
| **controller manager** | control plane | kontrol döngülerini çalıştırır (pod sayısını tutmak gibi) |
| **kubelet** | her node | o node'daki pod'ları başlatır, izler, durumunu bildirir |
| **container runtime** | her node | container'ları gerçekten çalıştırır (containerd) |
| **kube-proxy** | her node | Service'lere gelen trafiği doğru pod'lara yönlendirir |

**Node**, kümedeki bir makinedir (sanal ya da fiziksel). Yönetilen Kubernetes servislerinde (AWS EKS, Google GKE, Azure AKS) control plane'i sağlayıcı yönetir; sen sadece node'larla ve uygulamalarınla ilgilenirsin.

## 3. Temel nesneler

| nesne | ne işe yarar |
|---|---|
| **Pod** | en küçük birim: bir ya da birkaç container, aynı IP ve diski paylaşır. Geçicidir. |
| **Deployment** | "bu image'dan N kopya çalışsın" der; yeni sürümleri kesintisiz yayar |
| **ReplicaSet** | Deployment'ın altında, pod sayısını sabit tutar |
| **Service** | bir grup pod'a sabit bir isim ve adres verir, trafiği aralarında dağıtır |
| **Ingress** | dışarıdan gelen HTTP trafiğini yol ve alan adına göre Service'lere yönlendirir |
| **ConfigMap, Secret** | yapılandırma ve şifreleri image'ın dışında tutar |
| **Namespace** | kümeyi mantıksal bölümlere ayırır (ekip ya da ortam başına) |
| **Job, CronJob** | bir kez ya da zamanlanmış çalışıp biten işler (gecelik eğitim, veri işleme) |
| **StatefulSet, PersistentVolume** | kalıcı diski olan, kimliği sabit uygulamalar (veritabanları, Kafka) |

<!-- fig:k8sobjects -->

Nesneler YAML ile tanımlanır:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: tahmin-api
spec:
  replicas: 3
  selector:
    matchLabels: { app: tahmin }
  template:
    metadata:
      labels: { app: tahmin }
    spec:
      containers:
        - name: api
          image: registry.sirket.com/tahmin-api:1.4.2
          ports: [{ containerPort: 8000 }]
          resources:
            requests: { cpu: "1", memory: "2Gi" }     # yerleştirme için garanti edilen
            limits:   { cpu: "2", memory: "2Gi" }     # en fazla kullanabileceği
          readinessProbe:                              # trafik almaya hazır mı?
            httpGet: { path: /ready, port: 8000 }
          livenessProbe:                               # hâlâ canlı mı? değilse yeniden başlat
            httpGet: { path: /health, port: 8000 }
            initialDelaySeconds: 20
---
apiVersion: v1
kind: Service
metadata:
  name: tahmin-svc
spec:
  selector: { app: tahmin }
  ports: [{ port: 80, targetPort: 8000 }]
```

`kubectl apply -f tahmin.yaml` ile uygulanır. Kubernetes 3 pod başlatır ve `tahmin-svc` adresine gelen istekleri bu 3 pod'a dağıtır.

## 4. Kaynaklar: requests ve limits

- **requests:** pod'un **garanti** istediği kaynak. Scheduler pod'u, bu kadar boş kaynağı olan bir node'a yerleştirir.
- **limits:** pod'un **en fazla** kullanabileceği kaynak. CPU limitini aşan pod yavaşlatılır (throttling); bellek limitini aşan pod **öldürülür** (`OOMKilled`).

**Elle hesap:** her node'da 4 CPU var, bunun 0,5 CPU'su sistem bileşenlerine ayrılmış: kullanılabilir **3,5 CPU**. Pod'lar 1 CPU istiyorsa bir node'a 3 pod sığar (3 × 1 = 3 ≤ 3,5; 4 pod 4 CPU olurdu). Pod'lar 1,5 CPU isteseydi 2 pod sığardı (3 CPU), 0,5 CPU boş kalırdı. 10 pod için 1 CPU'lukta ⌈10 / 3⌉ = **4 node**, 1,5 CPU'lukta ⌈10 / 2⌉ = **5 node** gerekir. Requests'i gerçek kullanıma göre ayarlamak doğrudan maliyeti etkiler (bkz. [FinOps](#finops)).

## 5. Ölçekleme ve self-healing

### Horizontal Pod Autoscaler (HPA)

HPA, pod'ların ortalama CPU kullanımını (ya da istek sayısı gibi başka bir metriği) izler ve kopya sayısını hedefe göre ayarlar:

> istenen kopya = yukarı yuvarla( mevcut kopya × mevcut kullanım / hedef kullanım )

**Elle hesap:** 4 pod %90 CPU ile çalışıyor, hedef %60. İstenen = ⌈4 × 90 / 60⌉ = ⌈6⌉ = **6 pod**. Yük düşüp kullanım %30'a inerse: ⌈6 × 30 / 60⌉ = **3 pod**.

- **Cluster autoscaler:** HPA'nın istediği pod'lar node'lara sığmıyorsa ("Pending") kümeye yeni node ekler; node'lar uzun süre boş kalırsa çıkarır.
- **Vertical Pod Autoscaler (VPA):** pod başına requests değerlerini gerçek kullanıma göre ayarlar.

### Self-healing

- Bir container çökerse kubelet onu **yeniden başlatır**.
- `livenessProbe` başarısız olursa (uygulama donmuş ama süreç çalışıyor) container yeniden başlatılır.
- `readinessProbe` başarısız olursa pod **trafikten çıkarılır** ama öldürülmez; örneğin model dosyası daha yüklenirken.
- Bir **node çökerse**, üzerindeki pod'lar başka node'lara yeniden yerleştirilir.

Aşağıdaki simülasyonda yükü, HPA hedefini ve bir node'un çökmesini dene.

<!-- sim:k8slab -->

### Kesintisiz güncelleme (rolling update)

Deployment'ın image'ı değiştirilince Kubernetes pod'ları **sırayla** yeniler: önce yeni bir pod başlatır, hazır olunca (readiness) eski bir pod'u kapatır. `maxSurge` (aynı anda en fazla kaç fazla pod) ve `maxUnavailable` (aynı anda en fazla kaç pod eksik olabilir) ayarlarıyla hız ve güvenlik dengelenir. Sorun çıkarsa `kubectl rollout undo` ile önceki sürüme dönülür. Canary ve blue-green için bkz. [CI/CD](#ci-cd).

## 6. Ne zaman Kubernetes, ne zaman değil?

Kubernetes güçlüdür ama öğrenmesi ve işletmesi zordur. Küçük bir ekip ve birkaç servis için **Cloud Run, AWS Fargate, Azure Container Apps** gibi sunucusuz container servisleri çoğu zaman yeterlidir: container'ı verirsin, ölçeklemeyi sağlayıcı yapar. Kubernetes; çok sayıda servis, GPU'lu ML iş yükleri, karmaşık ağ ve güvenlik kuralları ya da bulutlar arası taşınabilirlik gerektiğinde değerini gösterir.

## ML ve data engineering'de nerede karşına çıkar?

| konu | nerede kullanılır |
|---|---|
| Deployment + HPA | tahmin API'lerinin yüke göre ölçeklenmesi |
| GPU node'ları | eğitim ve büyük model servisleri için ayrı GPU node grupları |
| Job ve CronJob | gecelik yeniden eğitim, toplu skorlama |
| KServe, Seldon | modelleri Kubernetes üzerinde standart bir şekilde servis etmek, canary ile |
| Kubeflow, Ray | ML pipeline'ları ve dağıtık eğitim |
| Spark on Kubernetes | Spark executor'larını pod olarak çalıştırmak (bkz. [Spark](#spark)) |
| Airflow KubernetesExecutor | her Airflow task'ını ayrı bir pod'da, kendi image'ıyla çalıştırmak (bkz. [Orchestration](#orchestration)) |

## Problemler: nasıl anlaşılır, nasıl çözülür?

**1. CrashLoopBackOff.**
- *Tespit:* `kubectl get pods` çıktısında pod durumu `CrashLoopBackOff`; yeniden başlatma sayısı sürekli artıyor.
- *Çözüm:* `kubectl logs <pod> --previous` ile çöken container'ın son loglarına bak; genelde eksik bir ortam değişkeni, ulaşılamayan bir veritabanı ya da hatalı bir komuttur.
- *Örnek:* model dosyasının yolu ConfigMap'te yanlış yazılmıştı; uygulama açılırken dosyayı bulamayıp çıkıyordu. Yol düzeltilince pod'lar çalıştı.

**2. OOMKilled.**
- *Tespit:* pod durumu `OOMKilled`, çıkış kodu 137.
- *Çözüm:* belleğin gerçek kullanımını ölç; bellek limitini artır ya da uygulamanın bellek kullanımını azalt (modeli bir kez yükle, büyük veriyi parça parça işle).
- *Örnek:* 3 GB'lık bir model 2 GB limitli bir pod'a yükleniyordu. Limit 4 GB'a çıkarıldı.

**3. Pending pod'lar.**
- *Tespit:* pod'lar `Pending` durumunda kalıyor; `kubectl describe pod` çıktısında "Insufficient cpu" ya da "Insufficient memory".
- *Çözüm:* cluster autoscaler; requests değerlerini gerçek kullanıma göre küçült; GPU gerekiyorsa uygun node grubu ekle.
- *Örnek:* pod'lar 4 CPU istiyordu ama gerçekte 0,8 CPU kullanıyordu. Requests 1 CPU'ya indirilince aynı node'lara 4 kat daha fazla pod sığdı.

**4. Hazır olmayan pod'a trafik gitmesi.**
- *Tespit:* her deploy'dan sonra birkaç dakika hata oranı yükseliyor.
- *Çözüm:* doğru bir `readinessProbe` tanımla: model yüklenip ilk tahmin yapılabilir olmadan "hazır" deme.
- *Örnek:* readiness probe olmadığı için pod'lar, model 40 saniyede yüklenmeden trafik almaya başlıyordu. Probe eklenince deploy sırasındaki hatalar kayboldu.

**5. Requests ve limits olmaması.**
- *Tespit:* bir pod bütün node'un CPU ve belleğini kullanıyor, aynı node'daki diğer uygulamalar yavaşlıyor ya da ölüyor ("noisy neighbour").
- *Çözüm:* her container'a requests ve limits ver; namespace başına kota (ResourceQuota) koy.
- *Örnek:* limitsiz bir veri işleme pod'u node'un 16 GB belleğinin tamamını kullandı ve aynı node'daki tahmin API'leri öldürüldü.

## Python ile

**Kubernetes Python istemcisiyle pod'ları listelemek ve ölçeklemek:**

```python
from kubernetes import client, config

config.load_kube_config()                         # küme içinde çalışıyorsa: config.load_incluster_config()
core, apps = client.CoreV1Api(), client.AppsV1Api()

for p in core.list_namespaced_pod("ml", label_selector="app=tahmin").items:
    print(p.metadata.name, p.status.phase, p.spec.node_name)

apps.patch_namespaced_deployment_scale("tahmin-api", "ml", {"spec": {"replicas": 6}})
```

**HPA'nın kararını elle hesaplamak:**

```python
import math

def hpa_istenen(mevcut, kullanim, hedef, en_az=2, en_cok=15):
    return max(en_az, min(en_cok, math.ceil(mevcut * kullanim / hedef)))

print(hpa_istenen(4, 90, 60))    # 6
print(hpa_istenen(6, 30, 60))    # 3
```

**Sık kullanılan kubectl komutları:**

```bash
kubectl get pods -n ml                          # pod'ları listele
kubectl describe pod tahmin-api-7d9f -n ml      # neden Pending ya da neden çöktü?
kubectl logs tahmin-api-7d9f -n ml --previous   # çöken container'ın logları
kubectl rollout status deployment/tahmin-api    # güncelleme nasıl gidiyor?
kubectl rollout undo deployment/tahmin-api      # önceki sürüme dön
```

## Sık yapılan hatalar

- **Pod'lara doğrudan IP ile bağlanmak.** Pod'lar geçicidir; Service kullan.
- **Requests ve limits vermemek.** Yerleştirme ve maliyet tahmin edilemez hale gelir.
- **Readiness ve liveness probe'larını karıştırmak.** Yavaş açılan bir uygulamaya sıkı bir liveness probe vermek, onu açılmadan sürekli öldürür.
- **Şifreleri image'a ya da YAML'a düz metin yazmak.** Secret ve bir secret manager kullan.
- **Veritabanını sıradan bir Deployment olarak çalıştırmak.** Kalıcı veri için StatefulSet ve PersistentVolume ya da yönetilen bir veritabanı kullan.
- **Küçük bir iş için Kubernetes kurmak.** Sunucusuz container servisleri çoğu zaman yeter.

## Kendini test et

<details><summary><b>1. 5 pod ortalama %80 CPU ile çalışıyor, HPA hedefi %50. HPA kaç pod ister? En fazla 6 pod sınırı varsa ne olur?</b></summary>

⌈5 × 80 / 50⌉ = ⌈8⌉ = **8 pod**. En fazla 6 sınırı varsa **6 pod** çalışır ve kullanım hedefin üstünde kalır: 5 × 80 / 6 ≈ %67.
</details>

<details><summary><b>2. Her node'da kullanılabilir 7 CPU ve 28 GB bellek var. Bir pod 2 CPU ve 10 GB bellek istiyor. Bir node'a kaç pod sığar? 9 pod için kaç node gerekir?</b></summary>

CPU'ya göre ⌊7 / 2⌋ = 3, belleğe göre ⌊28 / 10⌋ = 2. Küçük olan geçerli: **2 pod**. 9 pod için ⌈9 / 2⌉ = **5 node**. (Bellek darboğaz; CPU'nun 3'te 1'inden fazlası boş kalıyor.)
</details>

<details><summary><b>3. Model dosyası 60 saniyede yükleniyor. Bu sürede pod trafik almamalı ama öldürülmemeli de. Hangi probe'u nasıl ayarlarsın?</b></summary>

**readinessProbe**: model yüklenip `/ready` uç noktası başarılı dönene kadar pod trafik almaz. **livenessProbe** için `initialDelaySeconds` en az 60 saniye (ya da bir **startupProbe**) verilmeli; yoksa Kubernetes yüklenmekte olan uygulamayı donmuş sanıp yeniden başlatır ve pod hiç açılamaz.
</details>
