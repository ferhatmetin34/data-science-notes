## Bu konu neden var?

Bir veri bilimi projesi zamanla değişen dosyalardan oluşur: veri hazırlama kodu, model eğitimi betikleri, ayar dosyaları, notebook'lar, raporlar. "Dün çalışan model bugün neden kötü sonuç veriyor?", "Bu metriği hangi kod sürümüyle hesaplamıştık?", "İki kişi aynı dosyayı değiştirdi, hangisi doğru?" soruları ancak her değişikliğin kaydı tutuluyorsa cevaplanabilir. **Sürüm kontrol sistemi (version control system)**, dosyaların zaman içindeki bütün hâllerini, kimin neyi neden değiştirdiğini ve paralel çalışmaların nasıl birleştirildiğini kaydeden yazılımdır. **Git**, Linus Torvalds'ın 2005'te Linux çekirdeği için yazdığı ve bugün fiilen standart olan **dağıtık** bir sürüm kontrol sistemidir: her geliştiricinin bilgisayarında projenin bütün geçmişinin tam bir kopyası bulunur. **GitHub** ise Git depolarını barındıran ve üzerine kod inceleme (pull request), görev takibi ve otomasyon ekleyen bir hizmettir; Git'in kendisi değildir.

Git komutlarını ezberlemek mümkündür ama kırılgandır: beklenmedik bir durumda hangi komutun ne yapacağını bilmek için Git'in verisini nasıl sakladığını anlamak gerekir. Bu sayfa önce bu veri modelini kurar (nesneler, özetler, commit grafı, referanslar), sonra merge, rebase ve geri alma komutlarını bu model üzerinden açıklar, en sonda da günlük kullanım için bir komut rehberi verir. Bu sitenin kendisi de bir Git deposunda tutulur ve her sayfa bir commit ile yayına alınır.

**Kısaca:** Git, bir projenin bütün geçmişini her kopyada tutan dağıtık bir sürüm kontrol sistemidir; komutlarını güvenle kullanmak için verisini nasıl sakladığını, yani nesneleri, commit grafını ve referansları anlamak gerekir.

## Git'in veri modeli: içerik adresli nesneler

Git'in temelinde bir **içerik adresli depo (content-addressable store)** vardır: her veri parçası, içeriğinden hesaplanan bir özet değerle (hash) saklanır ve bu özetle bulunur. Bir dosyanın adı ya da konumu değil, içeriği kimliğini belirler. Git dört tür **nesne (object)** kullanır:

- **Blob**, bir dosyanın içeriğidir; adı ve izinleri blob'da değil, onu gösteren ağaçta tutulur.
- **Tree (ağaç)**, bir dizindir: içindeki her dosya ya da alt dizin için ad, izin ve blob ya da ağaç kimliği listesi.
- **Commit**, projenin bir anlık görüntüsüdür: en üst dizinin ağaç kimliği, ebeveyn commit'lerin kimlikleri, yazar ve tarih bilgisi ve commit mesajı.
- **Tag (etiket)**, belirli bir commit'e kalıcı bir ad veren nesnedir; sürüm numaraları için kullanılır.

Her nesnenin kimliği, nesnenin türü, boyutu ve içeriğinden oluşan dizinin SHA-1 özetidir:

$$\text{kimlik}(o) = \text{SHA-1}\big(\text{tür} \;\|\; \text{" "} \;\|\; \text{boyut} \;\|\; \texttt{\textbackslash 0} \;\|\; \text{içerik}\big)$$

**Terimler:**
- $\text{tür}$: `blob`, `tree`, `commit` ya da `tag` sözcüğü.
- $\text{boyut}$: içeriğin bayt cinsinden uzunluğu, ondalık sayı olarak yazılır.
- $\texttt{\textbackslash 0}$: başlığı içerikten ayıran sıfır baytı.
- $\|$: bayt dizilerini uç uca ekleme.
- SHA-1: 160 bitlik (40 onaltılık karakter) bir kriptografik özet fonksiyonu. Güncel Git sürümleri SHA-256 ile çalışan depoları da destekler.

**Çözümlü örnek.** İçeriği "merhaba" ve bir satır sonu olan bir dosya 8 bayttır. Git özetlenecek diziyi `blob 8\0merhaba\n` olarak kurar ve SHA-1 özeti `e995d8e1c89654fd0a6453c2da61fb6e9da262e6` çıkar. Python ile elle hesaplanan bu değer `git hash-object` komutunun verdiği değerle aynıdır (aşağıdaki kodda doğruluyoruz). Aynı içerik hangi dosya adıyla, hangi dizinde, hangi bilgisayarda kaydedilirse kaydedilsin aynı kimliği alır; bu yüzden Git aynı içeriği iki kez saklamaz.

Bu tasarımın en önemli sonucu, geçmişin değiştirilemez olmasıdır. Bir commit, ağacının kimliğini ve ebeveyninin kimliğini içerir; ağaç da içindeki blob'ların kimliklerini içerir. Tek bir dosyada tek bir bayt değişirse blob'un kimliği değişir, onu içeren ağacın içeriği ve dolayısıyla kimliği değişir, commit'in kimliği değişir ve bu commit'in ardından gelen bütün commit'lerin kimlikleri de değişir. Bu yapıya **Merkle ağacı** ya da genel olarak hash ile bağlanmış veri yapısı denir. Bir commit kimliğini bilmek, o noktaya kadar olan bütün proje geçmişinin içeriğini doğrulamaya yeter.

### Kimlikler neden çakışmaz?

İki farklı içerik aynı özeti alırsa Git onları karıştırırdı. Rastgele davranan 160 bitlik bir özetle $n$ farklı nesnede en az bir çakışma olma olasılığı **doğum günü probleminden** bulunur. $N = 2^{160}$ olası değer varken $n$ nesnenin hepsinin farklı olma olasılığı $\prod_{i=0}^{n-1}(1 - i/N) \approx e^{-n^2/(2N)}$ olduğundan:

$$P(\text{çakışma}) \approx 1 - e^{-n^2/(2N)} \approx \frac{n^2}{2^{161}}$$

**Terimler:**
- $n$: depodaki nesne sayısı.
- $N = 2^{160}$: SHA-1'in olası çıktı sayısı.
- Son yaklaşım, olasılık küçükken $1 - e^{-x} \approx x$ olmasından gelir.

**Çözümlü örnek.** Bir milyar ($10^9$) nesnelik dev bir depoda bile olasılık $10^{18} / 2^{161} \approx 3{,}4 \times 10^{-31}$'dir; bir trilyon nesnede $3{,}4 \times 10^{-25}$'tir. Yüzde 50 çakışma olasılığı için gereken nesne sayısı yaklaşık $\sqrt{2 \ln 2 \cdot 2^{160}} \approx 1{,}4 \times 10^{24}$'tür. Rastlantısal çakışma pratikte imkânsızdır. SHA-1'e karşı 2017'de gösterilen kasıtlı çakışma saldırısı (SHAttered) ise farklı bir tehdittir; Git bu yüzden saldırı kalıplarını tespit eden güçlendirilmiş bir SHA-1 kullanır ve SHA-256'ya geçişi destekler.

**Kısaca:** Git dosyaları, dizinleri ve commit'leri içeriklerinin SHA-1 özetiyle adlandırılan nesneler olarak saklar; özetler birbirine zincirlendiği için tek bir bayt değişikliği bütün sonraki kimlikleri değiştirir ve rastlantısal kimlik çakışması pratikte imkânsızdır.

## Üç alan: çalışma dizini, index ve depo

Git'te bir değişiklik kalıcı geçmişe girmeden önce üç alandan geçer:

- **Çalışma dizini (working tree)**, diskte gördüğünüz ve düzenlediğiniz dosyalardır.
- **Index (hazırlık alanı, staging area)**, bir sonraki commit'in nasıl görüneceğinin taslağıdır. `git add` bir dosyanın o anki içeriğini blob olarak kaydedip index'e yazar.
- **Depo (repository)**, `.git` dizinindeki nesneler ve referanslardır. `git commit`, index'teki taslaktan bir ağaç ve bir commit nesnesi üretir.

Index'in varlığı yeni başlayanlara gereksiz görünür ama işe yarar: bir dosyadaki iki ilgisiz değişiklikten yalnızca birini (`git add -p` ile) commit'e almak ya da çok sayıda değiştirilmiş dosyadan yalnızca bir mantıksal değişikliği oluşturanları seçmek mümkün olur. İyi bir commit tek bir mantıksal değişikliği içerir ve mesajı ne yapıldığını ve neden yapıldığını söyler.

**Referans (ref)**, bir commit kimliğine verilmiş okunabilir bir addır. **Dal (branch)**, yeni commit eklendikçe ileri kayan bir referanstır; teknik olarak `.git/refs/heads/` altında 41 baytlık bir metin dosyasıdır. Bu yüzden dal açmak Git'te neredeyse bedavadır: hiçbir dosya kopyalanmaz, yalnızca yeni bir etiket yazılır. **HEAD**, şu an hangi dalda çalıştığınızı gösteren özel bir referanstır; genellikle bir dalın adını gösterir. HEAD bir dal yerine doğrudan bir commit'i gösterirse buna **detached HEAD** denir; bu durumda yapılan commit'ler hiçbir dala ait olmaz ve dal açılmazsa kaybolabilir.

**Kısaca:** değişiklikler çalışma dizininden `git add` ile index'e, `git commit` ile depoya geçer; dallar commit'leri gösteren hafif etiketlerdir ve HEAD şu an bağlı olunan dalı gösterir.

## Commit grafı ve ortak ata

Her commit bir ya da daha çok ebeveyn commit'i gösterdiği için bütün commit'ler bir **yönlü döngüsüz graf (directed acyclic graph, DAG)** oluşturur. Graf döngüsüzdür, çünkü bir commit'in kimliği ebeveynlerinin kimliklerine bağlıdır ve bir commit kendisinden sonra oluşturulan bir commit'i ebeveyn olarak gösteremez. İlk commit'in ebeveyni yoktur, sıradan commit'lerin bir, birleştirme commit'lerinin iki ya da daha çok ebeveyni vardır. "Bir dalın geçmişi" denince, o dalın ucundan ebeveyn okları izlenerek ulaşılabilen bütün commit'ler kastedilir.

İki dalın **ortak atası (merge base)**, iki dalın ucundan da ulaşılabilen commit'ler arasında, bu kümedeki başka hiçbir commit'in atası olmayan, yani uçlara en yakın olan commit'tir. Graf kuramındaki adıyla iki düğümün **en düşük ortak atasıdır (lowest common ancestor)**. `git status`'un "ahead 2, behind 3" bilgisi de bu kümelerden hesaplanır:

$$\text{ileride}(A, B) = \big|\, \text{Ata}(A) \setminus \text{Ata}(B) \,\big|, \qquad \text{geride}(A, B) = \big|\, \text{Ata}(B) \setminus \text{Ata}(A) \,\big|$$

**Terimler:**
- $\text{Ata}(A)$: $A$ dalının ucundan ulaşılabilen bütün commit'lerin kümesi (uç dahil).
- $\setminus$: küme farkı; $A$'da olup $B$'de olmayan commit'ler.
- $|\cdot|$: kümenin eleman sayısı.

**Çözümlü örnek.** `main` dalı a → b → c → f, `feature` dalı a → b → d → e commit'lerinden oluşsun. $\text{Ata}(\text{main}) = \{a, b, c, f\}$, $\text{Ata}(\text{feature}) = \{a, b, d, e\}$'dir. Ortak atalar $a$ ve $b$'dir; $b$, $a$'nın torunu olduğu için ortak ata $b$'dir. `main`, `feature`'a göre 2 commit ileride ($c$, $f$) ve 2 commit geridedir ($d$, $e$). Simülasyondaki başlangıç durumu tam olarak budur.

**Kısaca:** commit'ler ebeveyn oklarıyla yönlü döngüsüz bir graf oluşturur; iki dalın ortak atası grafın en düşük ortak atasıdır ve ileride/geride sayıları ata kümelerinin farkından hesaplanır.

## Birleştirme: fast-forward ve üç yönlü merge

**Merge (birleştirme)**, başka bir dalın değişikliklerini şu anki dala katmaktır. İki durum vardır. Şu anki dalın ucu diğer dalın geçmişinde yer alıyorsa, yani şu anki dal hiç ayrılmamış ve yalnızca geride kalmışsa, Git yeni bir commit oluşturmaz, dal etiketini ileri kaydırır; buna **fast-forward** denir. İki dal ayrılmışsa Git **üç yönlü birleştirme (three-way merge)** yapar: ortak ata, şu anki dalın ucu ve diğer dalın ucu karşılaştırılır.

Üç yönlü birleştirmenin kuralı her bölge için basittir. Ortak atadaki hâle $T$, bizim dalımızdaki hâle $B$, diğer daldaki hâle $D$ diyelim:

$$\text{sonuç} = \begin{cases} D & B = T \;\text{(yalnızca onlar değiştirdi)} \\ B & D = T \;\text{(yalnızca biz değiştirdik)} \\ B & B = D \;\text{(ikimiz de aynı değişikliği yaptık)} \\ \text{çakışma} & \text{aksi hâlde} \end{cases}$$

**Terimler:**
- $T$: ortak atadaki (temel, base) metin bölgesi.
- $B$: şu anki dalın (bizim, ours) aynı bölgesi.
- $D$: birleştirilen dalın (onların, theirs) aynı bölgesi.
- Çakışma: iki taraf aynı bölgeyi farklı biçimde değiştirmiştir ve hangisinin doğru olduğuna yalnızca bir insan karar verebilir.

Ortak ata olmadan bu karar verilemezdi: yalnızca iki ucu karşılaştırarak bir satırın birinde "değiştirildiğini" mi yoksa diğerinde "eski hâlinde kaldığını" mı anlamak imkânsızdır. Üç yönlü birleştirmeyi mümkün kılan, ortak atanın "değişmemiş hâl"i göstermesidir.

**Çözümlü örnek.** Bir model ayar dosyasının ortak atadaki hâli `lr=0.1, derinlik=3, agac=100, metrik=auc, tohum=42` olsun. `main` dalı öğrenme oranını `lr=0.05` yapmış, `deney` dalı tohumu `tohum=7` yapmıştır. `lr` satırında $D = T$ olduğu için bizim değerimiz (0,05), `tohum` satırında $B = T$ olduğu için onların değeri (7) alınır ve sonuç çakışmasız `lr=0.05, …, tohum=7` olur. Git bu birleştirmeyi iki ebeveynli bir merge commit'i olarak kaydeder. Şimdi iki dal `derinlik` satırını farklı değiştirsin: biri 4, diğeri 5. Bu satırda $B \neq T$, $D \neq T$ ve $B \neq D$'dir; Git dosyaya `<<<<<<< HEAD`, `=======`, `>>>>>>>` işaretleriyle iki hâli de yazar ve birleştirmeyi durdurur. Git birleştirmeyi tek tek satırlar değil, değişen satır blokları (hunk) üzerinden yaptığı için bitişik iki satırın iki dalda ayrı ayrı değişmesi de çakışma sayılır.

Çakışma çözmek, dosyayı düzenleyip doğru hâli yazmak, işaretleri silmek, dosyayı `git add` ile işaretlemek ve `git commit` (ya da `git merge --continue`) ile birleştirmeyi tamamlamaktır. Vazgeçmek için `git merge --abort` birleştirmeden önceki duruma döner.

**Kısaca:** dal geride kalmışsa merge etiketi ileri kaydırır (fast-forward); dallar ayrılmışsa ortak ata, bizim uç ve onların ucu bölge bölge karşılaştırılır, yalnızca bir tarafın değiştirdiği bölgeler otomatik alınır ve iki tarafın farklı değiştirdiği bölgeler çakışma olarak insana bırakılır.

## Rebase: commit'leri yeniden uygulamak

**Rebase**, bir dalın ortak atadan sonraki commit'lerini başka bir dalın ucunun üstüne sırayla yeniden uygulayan işlemdir. Sonuç, sanki çalışma en baştan diğer dalın en güncel hâlinden başlamış gibi doğrusal bir geçmiştir. Rebase eski commit'leri taşımaz, **yenilerini üretir**: yeniden uygulanan her commit'in ebeveyni farklı olduğu için içeriği, dolayısıyla kimliği de farklıdır. Eski commit'ler hiçbir dal tarafından gösterilmez ve bir süre sonra temizlenir.

Bu, rebase'in altın kuralını doğurur: **başkalarıyla paylaşılmış commit'leri rebase etmeyin.** Başka biri eski commit'lerin üstüne çalışmışsa, sizin yeni kimlikli kopyalarınız onun geçmişiyle uyuşmaz; aynı değişiklikler iki kez görünür ve çakışmalar çıkar. Rebase, henüz yalnızca sizde olan bir özellik dalını göndermeden önce güncel `main`'e taşımak ve geçmişi temizlemek için idealdir. `git rebase -i` (etkileşimli rebase) commit'leri birleştirmek (squash), sıralamak, mesajlarını düzeltmek ya da silmek için kullanılır.

| | Merge | Rebase |
|---|---|---|
| Geçmiş | Olduğu gibi korunur, iki ebeveynli commit eklenir | Doğrusallaşır, commit'ler yeni kimliklerle kopyalanır |
| Paylaşılmış dallarda | Güvenli | Tehlikeli; başkalarının geçmişini bozar |
| Çakışmalar | Bir kez, birleştirme sırasında çözülür | Her yeniden uygulanan commit'te ayrı ayrı çıkabilir |
| Okunabilirlik | Gerçek çalışma sırasını gösterir, ama dallanmalar kalabalıklaşabilir | Okuması kolay tek çizgi, ama gerçek sırayı gizler |

**Kısaca:** rebase commit'leri yeni bir tabanın üstüne yeniden uygulayıp yeni kimlikli kopyalarını üretir; geçmişi doğrusal ve temiz yapar ama paylaşılmış commit'lerde kullanılmamalıdır.

## Geri almak: reset, revert ve restore

Git'te "geri almak" üç farklı şey anlamına gelebilir ve her birinin ayrı bir komutu vardır.

**`git restore`**, çalışma dizinindeki ya da index'teki bir dosyayı başka bir hâle (varsayılan olarak son commit'e ya da index'e) döndürür; geçmişe dokunmaz. "Bu dosyadaki kaydetmediğim değişiklikleri at" ya da "bu dosyayı hazırlık alanından çıkar" (`--staged`) için kullanılır.

**`git reset`**, şu anki dalın etiketini başka bir commit'e taşır. Seçeneği, index'in ve çalışma dizininin de bu commit'e göre güncellenip güncellenmeyeceğini belirler:

| Seçenek | Dal etiketi | Index | Çalışma dizini | Tipik kullanım |
|---|---|---|---|---|
| `--soft` | taşınır | değişmez | değişmez | Son commit'leri tek bir commit'te yeniden toplamak |
| `--mixed` (varsayılan) | taşınır | commit'e döner | değişmez | Commit'i geri alıp değişiklikleri hazırlanmamış olarak tutmak |
| `--hard` | taşınır | commit'e döner | commit'e döner | Bütün yerel değişiklikleri atmak (dikkat: kaydedilmemiş iş kaybolur) |

Reset geçmişi yeniden yazar: geri çekilen commit'ler hiçbir dal tarafından gösterilmez. Silinmezler; **reflog**, HEAD'in ve dalların son 90 gün içinde gösterdiği bütün commit'lerin yerel kaydıdır ve `git reflog` ile bulunan bir commit `git reset --hard <kimlik>` ile geri getirilebilir.

**`git revert`**, belirtilen commit'in değişikliklerini tersine çeviren **yeni bir commit** ekler. Geçmiş değişmez, yalnızca büyür; bu yüzden başkalarıyla paylaşılmış bir dalda yanlış bir commit'i geri almanın güvenli yolu revert'tür.

**Kısaca:** restore dosyaları, reset dal etiketini (ve isteğe bağlı olarak index ile çalışma dizinini) geri çeker ve geçmişi yeniden yazar, revert ise geri alan yeni bir commit ekler; paylaşılmış dallarda revert, yerel düzeltmelerde reset kullanılır ve kaybolan commit'ler reflog'dan bulunur.

## Uzak depolar ve pull request akışı

**Uzak depo (remote)**, aynı projenin başka bir yerdeki, genellikle GitHub gibi bir sunucudaki kopyasıdır; varsayılan adı `origin`'dir. Git dağıtık olduğu için yerel depo ile uzak depo eşittir ve senkronizasyon açık komutlarla yapılır:

- **`git fetch`** uzak depodaki yeni commit'leri indirir ve `origin/main` gibi **uzak izleme dallarını (remote-tracking branches)** günceller; sizin dallarınıza ve çalışma dizininize dokunmaz.
- **`git pull`** bir fetch ile ardından gelen bir merge'dür (ya da `--rebase` ile bir rebase'dir): uzaktaki değişiklikleri şu anki dalınıza katar.
- **`git push`** yerel commit'lerinizi uzak depoya gönderir ve uzaktaki dal etiketini ilerletir. Uzak dal sizin bilmediğiniz commit'ler içeriyorsa push reddedilir (non-fast-forward); önce pull yapmanız gerekir. `--force` bu kontrolü atlar ve başkalarının commit'lerini silebilir; gerekiyorsa daha güvenli olan `--force-with-lease` kullanılır.

Ekip çalışmasında en yaygın düzen **pull request (PR) akışıdır**: her iş `main`'den açılan kısa ömürlü bir dalda yapılır, dal uzak depoya gönderilir, GitHub'da bir pull request açılır, otomatik testler (CI) çalışır, bir ekip arkadaşı kodu inceler ve onaydan sonra dal `main`'e birleştirilir.

```mermaid
flowchart LR
    A[git switch -c ozellik] --> B[commit'ler]
    B --> C[git push -u origin ozellik]
    C --> D[Pull request]
    D --> E{Testler ve inceleme}
    E -->|düzeltme| B
    E -->|onay| F[main'e merge]
    F --> G[git switch main ve git pull]
```

**Kısaca:** fetch uzaktaki değişiklikleri yalnızca indirir, pull indirip katar, push yerel commit'leri gönderir ve uzak dal ilerideyse reddedilir; ekipler kısa ömürlü dallar, pull request, otomatik test ve kod incelemesiyle çalışır.

## Veri biliminde Git: .gitignore, notebook'lar ve büyük dosyalar

**`.gitignore`**, Git'in izlemeyeceği dosya ve dizin kalıplarını listeleyen bir dosyadır. Veri bilimi projelerinde genellikle şunlar dışarıda bırakılır: veri dosyaları (`data/`, `*.csv`, `*.parquet`), eğitilmiş modeller (`*.pkl`, `models/`), sanal ortamlar (`.venv/`), önbellekler (`__pycache__/`, `.ipynb_checkpoints/`) ve özellikle gizli bilgiler (`.env`, kimlik dosyaları). Bir dosya bir kez commit'lendikten sonra `.gitignore`'a eklemek onu geçmişten silmez; gizli bir anahtar yanlışlıkla gönderildiyse anahtarın kendisi hemen iptal edilip yenilenmelidir, çünkü geçmişteki kopyası herkese açıktır.

**Notebook'lar** JSON dosyalarıdır ve kodun yanında çıktıları, grafiklerin görüntülerini ve çalıştırma sayaçlarını da saklar. Bu yüzden iki küçük kod değişikliği yüzlerce satırlık fark üretir, birleştirme çakışmaları okunamaz hâle gelir ve depo şişer. **nbstripout**, notebook'lar commit'lenirken çıktıları otomatik olarak temizleyen bir Git filtresidir; **jupytext** notebook'u düz bir Python dosyası olarak eşleştirir ve farkları okunur kılar.

**Büyük dosyalar** Git için uygun değildir, çünkü her sürüm depoda tam olarak saklanır ve her klonda indirilir. **Git LFS (Large File Storage)**, büyük dosyaları ayrı bir sunucuda tutup depoya yalnızca küçük bir işaretçi dosyası (dosyanın özeti ve boyutu) koyar. **DVC (Data Version Control)** aynı fikri veri bilimi için genişletir: veri ve model dosyalarını bir bulut depolamada tutar, Git'e küçük `.dvc` meta dosyalarını koyar ve veri hazırlama ile eğitim adımlarını bir işlem hattı olarak tanımlayıp hangi kod ve veri sürümüyle hangi modelin üretildiğini kaydeder. Bu, [MLOps](#mlops)'taki yeniden üretilebilirlik ilkesinin temelidir.

**Kısaca:** veri, modeller, ortamlar ve gizli bilgiler `.gitignore` ile dışarıda bırakılır; notebook çıktıları nbstripout ile temizlenir, büyük dosyalar Git LFS ya da DVC ile işaretçi üzerinden sürümlenir.

## Komut rehberi

Aşağıdaki tablo günlük kullanımda en sık gereken komutları, ne yaptıklarını, ne zaman kullanıldıklarını ve sık kullanılan seçenekleriyle kısa birer örneği özetler.

| Komut | Ne yapar | Ne zaman kullanılır | Sık seçenekler ve örnek |
|---|---|---|---|
| `git init` | Bulunulan dizinde boş bir depo (`.git`) oluşturur | Yeni bir projeye sürüm kontrolü başlatırken | `git init -b main` (ilk dalın adını verir) |
| `git clone` | Uzak bir deponun tamamını (bütün geçmişiyle) kopyalar ve `origin` olarak bağlar | Var olan bir projede çalışmaya başlarken | `git clone <adres>`; büyük depoda yalnızca son hâl için `--depth 1` |
| `git status` | Hangi dalda olduğunuzu, değişmiş, hazırlanmış ve izlenmeyen dosyaları ve uzak dala göre ileride/geride durumunu gösterir | Her commit'ten önce ve bir şeyden emin olmadığınızda | `git status -s` (kısa biçim) |
| `git add` | Dosyaların o anki içeriğini index'e (bir sonraki commit'in taslağına) ekler | Commit'e girecek değişiklikleri seçerken | `git add veri.py`, `git add -p` (değişiklikleri parça parça seçmek) |
| `git commit` | Index'teki taslaktan yeni bir commit oluşturur | Bir mantıksal değişiklik tamamlandığında | `git commit -m "mesaj"`, `--amend` (son commit'i düzeltir, kimliğini değiştirir) |
| `git push` | Yerel commit'leri uzak depoya gönderir | Çalışmanızı paylaşmak ya da yedeklemek için | `git push -u origin ozellik` (ilk gönderimde izleme bağlantısı kurar) |
| `git pull` | Uzak dalı indirip şu anki dala katar (fetch + merge ya da rebase) | Başkalarının değişikliklerini almak için | `git pull --rebase` (gereksiz merge commit'i oluşturmaz) |
| `git fetch` | Uzak depodaki yenilikleri indirir, yalnızca `origin/...` dallarını günceller | Neyin değiştiğine dokunmadan bakmak için | `git fetch --prune` (uzakta silinmiş dalları temizler) |
| `git branch` | Dalları listeler, oluşturur ya da siler | Dalları görmek ya da düzenlemek için | `git branch -a`, `git branch -d eski-dal` |
| `git switch` | Başka bir dala geçer ya da yeni dal açıp ona geçer | Çalışılan dalı değiştirmek için | `git switch main`, `git switch -c yeni-ozellik` |
| `git checkout` | Eski, çok amaçlı komut: dal değiştirir ve dosyaları geri yükler | Eski belgelerde ve betiklerde; yeni kullanımda switch ve restore tercih edilir | `git checkout -b yeni-ozellik` |
| `git merge` | Başka bir dalı şu anki dala birleştirir | Bir özelliği ana dala katarken | `git merge ozellik`, `--no-ff` (fast-forward mümkünken de merge commit'i oluşturur), `--abort` |
| `git rebase` | Şu anki dalın commit'lerini başka bir dalın ucuna yeniden uygular | Yerel bir dalı göndermeden önce güncellemek ve temizlemek için | `git rebase main`, `git rebase -i HEAD~3`, `--continue`, `--abort` |
| `git stash` | Kaydedilmemiş değişiklikleri geçici olarak bir kenara koyar ve çalışma dizinini temizler | Yarım işi bırakıp başka bir dala acil geçmek gerektiğinde | `git stash push -m "yarım"`, `git stash pop` |
| `git log` | Commit geçmişini gösterir | Kim neyi ne zaman değiştirdi sorusu için | `git log --oneline --graph --all`, `git log -p dosya.py` |
| `git diff` | İki hâl arasındaki farkları satır satır gösterir | Commit'ten önce neyin değiştiğini görmek için | `git diff` (çalışma dizini–index), `git diff --staged` (index–son commit), `git diff main..ozellik` |
| `git reset` | Dal etiketini başka bir commit'e taşır; seçeneğe göre index'i ve çalışma dizinini de değiştirir | Yerel, henüz paylaşılmamış commit'leri geri almak için | `git reset --soft HEAD~1`, `git reset --hard origin/main` |
| `git revert` | Bir commit'i tersine çeviren yeni bir commit ekler | Paylaşılmış bir dalda hatalı bir commit'i geri almak için | `git revert <kimlik>`, merge commit'i için `-m 1` |
| `git restore` | Dosyaları çalışma dizininde ya da index'te başka bir hâle döndürür | Kaydedilmemiş değişiklikleri atmak ya da hazırlıktan çıkarmak için | `git restore veri.py`, `git restore --staged veri.py` |
| `git tag` | Bir commit'e kalıcı bir ad verir | Sürüm yayınlarken (ör. model v1.2'nin kodu) | `git tag -a v1.2 -m "mesaj"`, `git push origin v1.2` |
| `git remote` | Uzak depo bağlantılarını listeler ve düzenler | Bir depoyu yeni bir sunucuya bağlarken | `git remote -v`, `git remote add origin <adres>` |
| `git cherry-pick` | Başka bir daldaki tek bir commit'in değişikliğini şu anki dala yeni bir commit olarak uygular | Bütün dalı değil yalnızca bir düzeltmeyi almak için | `git cherry-pick <kimlik>` |

**Kısaca:** günlük akış status, add, commit, pull ve push'tan oluşur; dallar switch ile, birleştirme merge ya da rebase ile, geri alma restore, reset ya da revert ile yapılır ve log ile diff geçmişi incelemenin temel araçlarıdır.

## Birbirine benzeyen komutlar

| Karşılaştırma | Fark | Hangisini ne zaman? |
|---|---|---|
| `fetch` ve `pull` | fetch yalnızca indirir ve uzak izleme dallarını günceller; pull indirdikten sonra şu anki dala merge ya da rebase eder | Ne geleceğini önce görmek istiyorsanız fetch ve `git log main..origin/main`; güveniyorsanız pull |
| `merge` ve `rebase` | merge geçmişi korur ve birleştirme commit'i ekler; rebase commit'leri yeni kimliklerle yeniden uygular | Paylaşılmış dallarda merge; yalnızca sizde olan dalı güncellerken rebase |
| `reset`, `revert` ve `restore` | reset dal etiketini taşır ve geçmişi yeniden yazar; revert tersine çeviren yeni bir commit ekler; restore yalnızca dosyaları değiştirir | Yerel commit'ler için reset, paylaşılmış commit'ler için revert, commit'lenmemiş dosya değişiklikleri için restore |
| `checkout` ve `switch` | checkout hem dal değiştirir hem dosya geri yükler; Git 2.23 bu iki işi switch ve restore olarak ayırmıştır | Yeni kullanımda dal için switch, dosya için restore |

**Kısaca:** fetch güvenli bir bakış, pull bakış artı birleştirmedir; merge geçmişi korur, rebase yeniden yazar; reset geçmişi, revert geleceği, restore dosyaları değiştirir; switch ve restore, checkout'un iki işini ayırır.

## Kaynaklar nerede ayrışıyor?

| Konu | Farklılık | Ne yapmalı? |
|---|---|---|
| Merge mi rebase mi | Bazı ekipler doğrusal geçmiş için hep rebase ister, bazıları gerçek geçmişi korumak için hep merge kullanır | Ekibin kuralına uyun; paylaşılmış commit'leri hiçbir zaman rebase etmeyin |
| `git pull` varsayılanı | Eski Git sürümleri pull'da merge yapar; güncel sürümler ayrılan dallarda davranışın (`pull.rebase`) açıkça seçilmesini ister | `git config pull.rebase true` ya da `false` ile davranışı açıkça belirleyin |
| Dal stratejisi | Git Flow uzun ömürlü develop ve release dallarını önerir; trunk-based development kısa ömürlü dallarla doğrudan ana dala sık birleştirmeyi önerir | Sürekli yayın yapan ekipler ve veri bilimi projeleri için kısa ömürlü dallar daha basittir |
| Notebook'ları sürümleme | Bazı rehberler çıktılarla birlikte commit'lemeyi (sonuçlar görünsün diye), bazıları çıktıları her zaman temizlemeyi önerir | Kod deposunda çıktıları temizleyin; sonuçları rapor ya da deney takip aracında saklayın |
| Büyük dosyalar | Git LFS dosya düzeyinde sürümleme sağlar; DVC veri ve işlem hattı sürümlemesine odaklanır | Yalnızca büyük ikili dosyalar için LFS, veri ve model sürümlerini kodla bağlamak için DVC |

**Kısaca:** kaynaklar merge-rebase tercihi, pull'ın varsayılan davranışı, dal stratejisi, notebook çıktıları ve büyük dosya araçları konusunda ayrışır; ortak ilke paylaşılmış geçmişi yeniden yazmamak ve davranışları açıkça yapılandırmaktır.

## Simülasyon: commit grafı

Simülasyonda iki dallı küçük bir proje var: `main` ve `feature` dalları ortak bir commit'ten ayrılmış ve ikisi de ikişer commit ilerlemiş. Düğmelerle commit ekleyebilir, dal açabilir, dallar arasında geçebilir, merge ve rebase yapabilir, reset ve revert ile geri alabilirsin. Her işlemden sonra karşılık gelen git komutu ve ne olduğunun açıklaması grafın altında görünür.

<!-- sim -->

Denemeye değer birkaç şey:

- Başlangıçta `main`, `feature`'a göre 2 commit ileride ve 2 commit geridedir; ortak ata turuncu halkayla işaretlidir. Merge yapınca mor, iki ebeveynli bir merge commit'i oluşur ve `main` artık 3 commit ileride, 0 commit geride olur.
- Baştan başlayıp rebase yapınca `main`'in iki commit'i (`c` ve `f`) `feature`'ın ucunun üstüne ′ işaretli yeni kopyalar olarak eklenir; eski iki commit açık griye döner ve sahipsiz commit sayısı 2 olur.
- Rebase'den sonra `feature` dalına geçip `main`'i merge edersen fast-forward olur: etiket ileri kayar, yeni commit oluşmaz ve iki dal aynı commit'i gösterir.
- Merge'den sonra `reset --hard HEAD~1` yapınca merge commit'i sahipsiz kalır; `revert HEAD` ise geçmişi koruyup yeni bir commit ekler.

**Kısaca:** merge iki ebeveynli bir commit ekleyerek geçmişi korur, rebase commit'leri yeni kimliklerle kopyalayıp eskilerini sahipsiz bırakır, reset etiketi geri çeker, revert ise yeni bir commit ekler.

## Python ile

Aşağıdaki kod geçici bir dizinde gerçek `git` komutlarını çalıştırır ve internet gerektirmez. Yazar adı ve tarihi sabitlendiği için commit kimlikleri her çalıştırmada aynı çıkar. Kod önce bir blob'un ve bir commit'in kimliğini elle hesaplayıp Git'in verdiğiyle karşılaştırır, sonra uzak satırlarda çakışmasız bir üç yönlü birleştirme, aynı satırda bir çakışma, revert, reset ve rebase örneklerini çalıştırır ve en sonda doğum günü sınırını hesaplar.

```python
import hashlib, os, subprocess, tempfile, zlib

# 1) Git bir içerik adresli depodur: nesnenin kimliği içeriğinin SHA-1 özetidir
icerik = b"merhaba\n"
basliksiz = b"blob " + str(len(icerik)).encode() + b"\0" + icerik
print("elle blob kimliği :", hashlib.sha1(basliksiz).hexdigest())

ortam = dict(os.environ, GIT_AUTHOR_NAME="Ornek Kisi", GIT_AUTHOR_EMAIL="ornek@example.com",
             GIT_COMMITTER_NAME="Ornek Kisi", GIT_COMMITTER_EMAIL="ornek@example.com",
             GIT_AUTHOR_DATE="2026-12-21T10:00:00+0300", GIT_COMMITTER_DATE="2026-12-21T10:00:00+0300")
d = tempfile.mkdtemp()
def git(*args, girdi=None):
    r = subprocess.run(["git", *args], cwd=d, env=ortam, input=girdi, capture_output=True, text=True)
    return (r.stdout + r.stderr).strip()

git("init", "-q", "-b", "main")
print("git hash-object   :", git("hash-object", "--stdin", girdi="merhaba\n"))

# 2) Bir commit = ağaç kimliği + ebeveynler + yazar bilgisi + mesaj; onun da kimliği SHA-1'dir
def yaz(dosya, metin):
    with open(os.path.join(d, dosya), "w") as f: f.write(metin)
def oku(dosya): return open(os.path.join(d, dosya)).read().replace("\n", " ")
yaz("ayar.txt", "lr=0.1\nderinlik=3\nagac=100\nmetrik=auc\ntohum=42\n")
git("add", "ayar.txt"); git("commit", "-q", "-m", "ilk ayarlar")
ham = git("cat-file", "commit", "HEAD") + "\n"
elle = hashlib.sha1(f"commit {len(ham.encode())}\0".encode() + ham.encode()).hexdigest()
print("commit içeriği    :", ham.split("\n")[0][:20], "... |", ham.split("\n")[1][:30], "...")
print("elle commit kimliği == git:", elle == git("rev-parse", "HEAD"))

# 3) İki dal birbirinden uzak satırları değiştiriyor: üç yönlü birleştirme çakışmasız biter
git("switch", "-q", "-c", "deney")
yaz("ayar.txt", "lr=0.1\nderinlik=3\nagac=100\nmetrik=auc\ntohum=7\n"); git("commit", "-qam", "tohum 7")
git("switch", "-q", "main")
yaz("ayar.txt", "lr=0.05\nderinlik=3\nagac=100\nmetrik=auc\ntohum=42\n"); git("commit", "-qam", "lr 0.05")
print("merge-base        :", git("merge-base", "main", "deney") == git("rev-list", "--max-parents=0", "HEAD"))
git("merge", "-q", "--no-edit", "deney")
print("birleşmiş dosya   :", oku("ayar.txt"), "| ebeveyn sayısı:", len(git("log", "-1", "--format=%P").split()))

# 4) Bitişik satırlar ya da aynı satır değişirse çakışma çıkar
git("switch", "-q", "-c", "hizli"); yaz("ayar.txt", "lr=0.05\nderinlik=5\nagac=100\nmetrik=auc\ntohum=7\n"); git("commit", "-qam", "derinlik 5")
git("switch", "-q", "main");        yaz("ayar.txt", "lr=0.05\nderinlik=4\nagac=100\nmetrik=auc\ntohum=7\n"); git("commit", "-qam", "derinlik 4")
print(git("merge", "hizli").splitlines()[1])
print("çakışan dosya     :", oku("ayar.txt"))
git("merge", "--abort")

# 5) revert geçmişe yeni bir commit ekler, reset ise dal etiketini geri çeker
once = git("rev-list", "--count", "HEAD")
git("revert", "--no-edit", "HEAD")
print("revert: commit sayısı", once, "->", git("rev-list", "--count", "HEAD"), "| dosya:", oku("ayar.txt"))
git("reset", "-q", "--hard", "HEAD~1")
print("reset --hard HEAD~1: commit sayısı", git("rev-list", "--count", "HEAD"), "| reflog:", git("reflog", "-1").split(":")[1].strip())

# 6) Rebase commit'leri yeni kimliklerle yeniden uygular
eski = git("rev-parse", "--short", "hizli")
git("switch", "-q", "hizli"); git("rebase", "-q", "-X", "theirs", "main")
print("hizli dalının ucu: rebase öncesi", eski, "sonrası", git("rev-parse", "--short", "HEAD"),
      "| ebeveyni main mi:", git("rev-parse", "HEAD~1") == git("rev-parse", "main"))

# 7) Çakışma olasılığı: n rastgele 160 bitlik kimlikte en az bir eşleşme ≈ n^2 / 2^161
for n in [10**6, 10**9, 10**12]:
    print(f"n = {n:.0e}: olasılık ≈ {n * n / 2**161:.1e}")
```

Çıktı:

```
elle blob kimliği : e995d8e1c89654fd0a6453c2da61fb6e9da262e6
git hash-object   : e995d8e1c89654fd0a6453c2da61fb6e9da262e6
commit içeriği    : tree c7e1fdd4201a48b ... | author Ornek Kisi <ornek@examp ...
elle commit kimliği == git: True
merge-base        : True
birleşmiş dosya   : lr=0.05 derinlik=3 agac=100 metrik=auc tohum=7  | ebeveyn sayısı: 2
CONFLICT (content): Merge conflict in ayar.txt
çakışan dosya     : lr=0.05 <<<<<<< HEAD derinlik=4 ======= derinlik=5 >>>>>>> hizli agac=100 metrik=auc tohum=7 
revert: commit sayısı 5 -> 6 | dosya: lr=0.05 derinlik=3 agac=100 metrik=auc tohum=7 
reset --hard HEAD~1: commit sayısı 5 | reflog: reset
hizli dalının ucu: rebase öncesi 67ffe4d sonrası 8cb95b8 | ebeveyni main mi: True
n = 1e+06: olasılık ≈ 3.4e-37
n = 1e+09: olasılık ≈ 3.4e-31
n = 1e+12: olasılık ≈ 3.4e-25
```

Çıktı metindeki modeli adım adım doğrular. Elle hesaplanan blob ve commit kimlikleri Git'inkilerle birebir aynıdır, yani Git'in kimlikleri gerçekten içeriğin SHA-1 özetidir. Uzak satırları değiştiren iki dal çakışmasız birleşir ve merge commit'inin iki ebeveyni vardır; aynı satırı değiştiren dallar çakışma işaretleri üretir. Revert commit sayısını 5'ten 6'ya çıkarır ve dosyayı önceki hâline döndürür; reset ise sayıyı yeniden 5'e indirir ve bu hareket reflog'a kaydedilir. Rebase, `hizli` dalının ucunu yeni bir kimlikle (67ffe4d yerine 8cb95b8) yeniden oluşturur ve yeni commit'in ebeveyni artık `main`'dir.

**Kısaca:** kod Git'in içerik adresli kimliklerini, üç yönlü birleştirmenin çakışmalı ve çakışmasız sonuçlarını ve revert, reset ile rebase'in geçmişe etkisini gerçek bir depoda doğrular.

## Sık görülen sorunlar ve nasıl çözülür?

- **Push reddedildi ("non-fast-forward").** Uzak dalda sizin almadığınız commit'ler var. `git pull --rebase` ile onları alıp kendi commit'lerinizi üstlerine yerleştirin, çakışma varsa çözün ve yeniden push edin. `--force` kullanmayın; zorunluysa `--force-with-lease` kullanın.
- **Birleştirmede çakışma çıktı.** `git status` çakışan dosyaları listeler. Her dosyada işaretler arasındaki iki hâli okuyup doğru sonucu yazın, işaretleri silin, `git add` ile işaretleyin ve `git commit` ya da `git rebase --continue` ile devam edin. Vazgeçmek için `--abort`.
- **Yanlış dala commit yaptım.** Commit'in kimliğini not edin, doğru dala geçip `git cherry-pick <kimlik>` ile alın, yanlış daldan `git reset --hard HEAD~1` ile çıkarın (commit paylaşılmadıysa).
- **Bir commit'i ya da dalı kaybettim.** `git reflog` HEAD'in son gösterdiği bütün commit'leri listeler; kaybolan commit'i bulup `git switch -c kurtarma <kimlik>` ile yeni bir dala bağlayın.
- **Gizli bir anahtarı commit'ledim.** Önce anahtarı hizmet sağlayıcıda iptal edip yenisini oluşturun, çünkü geçmişteki kopyası artık açıktır. Sonra dosyayı `.gitignore`'a ekleyin; geçmişten temizlemek gerekiyorsa `git filter-repo` gibi bir araç kullanın ve ekibi bilgilendirin.
- **Depo büyük veri ya da model dosyalarıyla şişti.** Dosyaları `.gitignore`'a ekleyin, Git LFS ya da DVC'ye taşıyın; geçmişteki büyük dosyaları kaldırmak için yine geçmişi yeniden yazmak gerekir.
- **Notebook farkları okunamıyor ve sürekli çakışıyor.** nbstripout ile çıktıları commit'ten önce otomatik temizleyin, jupytext ile notebook'un Python eşini sürümleyin ve uzun kodu notebook'tan modüllere taşıyın.
- **Detached HEAD uyarısı.** Bir commit'e ya da etikete doğrudan geçtiniz. Yalnızca bakıyorsanız sorun yok; değişiklik yapacaksanız `git switch -c yeni-dal` ile o noktadan bir dal açın.

**Kısaca:** reddedilen push'u pull --rebase, çakışmayı dikkatli düzenleme, yanlış dalı cherry-pick ve reset, kaybolan commit'i reflog, sızan anahtarı iptal ve geçmiş temizliği, büyük dosyaları LFS ya da DVC, notebook sorunlarını nbstripout ve jupytext çözer.

## Kendini sına

<details><summary>1. İçeriği aynı iki dosya farklı adlarla farklı dizinlerde duruyor. Git bunları kaç blob olarak saklar? Neden?</summary>

Tek blob olarak. Blob'un kimliği yalnızca türünden, boyutundan ve içeriğinden hesaplanır; dosya adı ve konumu blob'da değil, onu gösteren ağaç nesnelerinde tutulur. Aynı içerik aynı kimliği verdiği için bir kez saklanır.
</details>

<details><summary>2. Üç commit önceki bir dosyada tek bir karakteri değiştirip geçmişi yeniden yazarsanız hangi kimlikler değişir?</summary>

O dosyanın blob'u, onu içeren bütün ağaçlar, o commit ve ondan sonraki bütün commit'ler. Her commit ebeveyninin kimliğini içerdiği için değişiklik zincir boyunca ileriye taşınır.
</details>

<details><summary>3. `main` a → b → c, `ozellik` a → b → d → e → f ise ortak ata nedir? `main` ozellik'e göre kaç commit ileride ve geride, `git merge ozellik` ne yapar?</summary>

Ortak ata b'dir. main 1 commit (c) ileride, 3 commit (d, e, f) geridedir. İki dal ayrıldığı için fast-forward olmaz; Git b, c ve f'yi karşılaştıran üç yönlü bir birleştirme yapar ve iki ebeveynli (c ve f) bir merge commit'i oluşturur.
</details>

<details><summary>4. Ortak atada bir satır `epoch=10`. Bizim dalda `epoch=20`, diğer dalda `epoch=10`. Birleştirme sonucu nedir? Diğer dal `epoch=30` olsaydı?</summary>

İlk durumda yalnızca biz değiştirdik ($D = T$), sonuç `epoch=20`'dir. İkinci durumda iki taraf da aynı satırı farklı değiştirmiştir ($B \neq T$, $D \neq T$, $B \neq D$), bu yüzden çakışma çıkar ve karar insana kalır.
</details>

<details><summary>5. Ekip arkadaşlarınızla paylaştığınız `main` dalındaki hatalı bir commit'i nasıl geri alırsınız? Neden reset değil?</summary>

`git revert <kimlik>` ile commit'in değişikliklerini tersine çeviren yeni bir commit ekleyip push edersiniz. Reset geçmişi yeniden yazar; arkadaşlarınızın kopyalarında silinen commit hâlâ bulunur, bir sonraki pull'da geri gelir ya da push'ları reddedilir.
</details>

<details><summary>6. `git fetch` ile `git pull` arasındaki fark nedir? Hangisi çalışma dizininizi değiştirir?</summary>

fetch yalnızca uzak depodaki yeni commit'leri indirir ve `origin/main` gibi uzak izleme dallarını günceller; dallarınıza ve dosyalarınıza dokunmaz. pull ise fetch'ten sonra şu anki dala merge ya da rebase yapar ve çalışma dizinini değiştirir.
</details>

<details><summary>7. Depoda $10^{10}$ nesne olsaydı rastlantısal bir SHA-1 çakışmasının olasılığı yaklaşık nedir?</summary>

$n^2 / 2^{161} = 10^{20} / 2^{161} \approx 3{,}4 \times 10^{-29}$. Pratikte sıfırdır.
</details>
