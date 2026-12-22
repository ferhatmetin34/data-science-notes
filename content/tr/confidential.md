## Bu konu neden önemli?

Veri üç farklı durumda bulunur:

| Durum | Örnek | Nasıl korunur? |
|---|---|---|
| **Durağan (at rest)** | Diskte duran bir hasta tablosu | Disk şifreleme |
| **Yolda (in transit)** | İnternetten gönderilen bir dosya | HTTPS / TLS |
| **Kullanımda (in use)** | Model eğitilirken bellekte açık duran veri | **Bu konunun araçları** |

İlk iki durum yıllardır çözülmüş durumda. Ama bir hesap yapmak için veri neredeyse her zaman açılır: bellekte düz metin olarak durur. Bulutta çalışıyorsan bu, bulut şirketinin ya da sunucuya sızan birinin veriyi görebileceği anlamına gelir.

Bu konudaki üç araç bu boşluğu kapatmaya çalışır:

1. **Confidential computing (TEE):** hesabı, sunucunun sahibinin bile içini göremediği kilitli bir donanım odasında yapmak.
2. **Homomorphic encryption (HE):** şifreli veriyi hiç açmadan, şifreli haliyle hesap yapmak.
3. **Secure multi-party computation (SMPC):** birkaç tarafın, kimse kendi verisini göstermeden ortak bir sonucu hesaplaması.

Differential privacy "sonuçtan kişiler hakkında ne öğrenilebilir?" sorusuyla ilgilenir. Bu üç araç ise "hesap yapılırken veriyi kim görebilir?" sorusuyla ilgilenir. İkisi birbirini tamamlar.

## 1. Confidential computing: kilitli oda (TEE)

**Sezgi.** Bir apartmanda kiracısın. Ev sahibinin her odanın anahtarı var. Şimdi öyle bir oda düşün ki duvarları çelik, anahtarı sadece sende, ev sahibi bile kapıyı açamıyor. Üstelik kapının önünde bir tabela var ve içeride tam olarak hangi işin yapıldığını garanti ediyor.

**Trusted Execution Environment (TEE)** işlemcinin içindeki böyle bir odadır (enclave da denir):

- İçerideki veri bellekte şifreli durur; sadece işlemcinin içinde, hesap anında açılır.
- Sunucunun işletim sistemi, bulut şirketi ya da sistem yöneticisi bu belleği okuyamaz.
- **Attestation:** oda, dışarıya "içimde tam olarak şu kod çalışıyor" diye donanım imzalı bir kanıt verir. Veri sahibi ancak bu kanıtı kontrol ettikten sonra verisini gönderir.

**Adım adım örnek.** İki banka ortak bir fraud modeli eğitmek istiyor ama müşteri verisini birbirine göstermek istemiyor.

1. Bulutta bir TEE açılır; içine eğitim kodu yüklenir.
2. TEE, attestation ile "içimde şu kod var" der. İki banka da kodun kendi onayladıkları kod olduğunu kontrol eder.
3. Her banka verisini, sadece bu TEE'nin açabileceği bir anahtarla şifreleyip gönderir.
4. Model TEE içinde eğitilir. Dışarıya sadece model ağırlıkları çıkar.
5. Bulut şirketi de, diğer banka da ham veriyi hiç görmez.

> **Gerçek hayatta:** Büyük bulut sağlayıcıları "confidential VM" adıyla bu tür makineler kiralıyor. Bazı yapay zekâ şirketleri, kullanıcının mesajlarının sunucuda bile kimse tarafından okunamaması için dil modellerini bu tür donanımda çalıştırıyor.

**Bedeli:** genelde hız kaybı azdır (çoğu iş yükünde yüzde birkaç ile yüzde yirmi arası). Ama donanım üreticisine güvenmen gerekir ve geçmişte bu odalara "yan kanal" (side-channel) saldırıları yapılabildiği görüldü.

## 2. Homomorphic encryption: eldivenli kutu

**Sezgi.** Bir kuyumcuya altın veriyorsun ama çalışanların altına dokunmasını istemiyorsun. Altını kilitli, şeffaf olmayan bir kutuya koyuyorsun. Kutunun yanında eldivenler var: çalışan elini sokup altını işleyebiliyor ama ne yaptığını göremiyor ve altını dışarı çıkaramıyor. Kutuyu sonunda sadece sen açabiliyorsun.

**Homomorphic encryption**, şifreli sayılar üzerinde işlem yapmayı sağlar:

$$\text{Dec}\big(\text{Enc}(a) \otimes \text{Enc}(b)\big) = a + b$$

Sade cümleyle: iki şifreli sayı üzerinde belli bir işlem yapınca, sonuç açıldığında gerçek sayıların toplamı çıkar. Hesabı yapan taraf a'yı da, b'yi de, sonucu da hiç görmez.

**Elle çözülmüş örnek (oyuncak Paillier).** Gerçekte anahtarlar yüzlerce basamaklıdır. Burada çok küçük bir anahtar kullanıyoruz: $n = 35$, $n^2 = 1225$.

- Sen iki maaşı şifreliyorsun: **a = 12** ve **b = 9** (bin TL cinsinden).
- Şifreleme her seferinde rastgele bir sayı da kullanır. Sonuç: $\text{Enc}(12) = 228$, $\text{Enc}(9) = 712$.
- Buluta sadece 228 ve 712 gider. Bu sayılar 12 ve 9'a hiç benzemiyor.
- Bulut iki şifreli sayıyı çarpar: $228 \times 712 = 162.336$. 1225'e bölümünden kalanı alır: **636**.
- Sen 636'yı gizli anahtarınla açarsın ve **21** bulursun. Bu, $12 + 9$'dur.

Bulut toplama işlemini yaptı ama hiçbir maaşı görmedi.

**Neden çalışıyor?** Bu yöntemde şifreleme, sayıyı bir üsse koymaya benzer: $\text{Enc}(a) \approx g^a$. Üslü sayıları çarpınca üsler toplanır: $g^a \cdot g^b = g^{a+b}$. Şifreli dünyadaki "çarpma", gerçek dünyadaki "toplama"ya denk gelir.

<!-- fig:paillier -->

**HE türleri:**

| Tür | Ne yapabilir? | Örnek kullanım |
|---|---|---|
| **Partially homomorphic** | Sadece toplama ya da sadece çarpma (sınırsız sayıda) | Şifreli oy sayma, şifreli maaş toplamı |
| **Somewhat homomorphic** | İkisini de yapar ama sınırlı sayıda | Kısa hesaplar |
| **Fully homomorphic (FHE)** | Toplama ve çarpmayı istediği kadar yapar, yani her hesabı | Şifreli veri üzerinde model tahmini |

Ondalık sayılarla çalışan **CKKS** gibi şemalar makine öğrenmesi için özellikle uygundur: biraz yaklaşık sonuç verirler, ama bir model tahmini için bu yeterlidir.

> **Gerçek hayatta:** Bazı telefon üreticileri, telefondaki bir fotoğrafın ünlü bir yere ait olup olmadığını sunucuya soruyor ama soruyu şifreli gönderiyor. Sunucu şifreli soru üzerinde arama yapıyor ve hangi fotoğrafın sorulduğunu bilmiyor.

**Bedeli:** çok yavaş. FHE ile bir hesap, şifresiz halinden binlerce, hatta milyonlarca kat yavaş olabilir. Ayrıca her işlem şifreli sayıya biraz "gürültü" ekler; çok fazla çarpma yapılırsa sonuç bozulur. Bu yüzden derin modeller yerine genelde basit modeller (lineer modeller, küçük ağlar) şifreli çalıştırılır.

## 3. Secure multi-party computation: parçalara bölünmüş sır

**Sezgi.** Üç arkadaş ortalama maaşlarını öğrenmek istiyor ama kimse kendi maaşını söylemek istemiyor. Çözüm: herkes kendi sayısını rastgele parçalara böler ve her arkadaşa bir parça verir. Tek bir parça hiçbir şey söylemez. Ama tüm parçaların toplamı, tüm maaşların toplamına eşittir.

Bu yönteme **additive secret sharing** denir. Hesaplar bir "saat" üzerinde yapılır: örneğin 1000'de bir başa dönen bir saat (mod 1000).

**Elle çözülmüş örnek.** Üç hastane toplam diyabetli hasta sayısını öğrenmek istiyor: A'da 120, B'de 85, C'de 64 hasta var.

Her hastane sayısını üç parçaya böler. İlk iki parça tamamen rastgele seçilir, üçüncüsü toplamı tutturacak şekilde hesaplanır:

| | Gerçek sayı | Sunucu 1'e | Sunucu 2'ye | Sunucu 3'e | Kontrol (mod 1000) |
|---|---|---|---|---|---|
| A | 120 | 517 | 303 | 300 | 517 + 303 + 300 = 1120 → **120** |
| B | 85 | 902 | 411 | 772 | 902 + 411 + 772 = 2085 → **85** |
| C | 64 | 150 | 679 | 235 | 150 + 679 + 235 = 1064 → **64** |

Örneğin A için: $120 - 517 - 303 = -700$. Saat üzerinde $-700$, $300$'e denk gelir (çünkü $-700 + 1000 = 300$).

Her sunucu sadece kendi sütununu toplar:

- Sunucu 1: 517 + 902 + 150 = 1569 → **569**
- Sunucu 2: 303 + 411 + 679 = 1393 → **393**
- Sunucu 3: 300 + 772 + 235 = 1307 → **307**

Sunucular sadece bu üç toplamı paylaşır: 569 + 393 + 307 = 1269 → **269**. Gerçekten de 120 + 85 + 64 = 269.

Sunucu 1'in gördüğü 517, 902 ve 150 sayıları tamamen rastgeledir. Bunlardan A'nın 120 hastası olduğunu çıkarmak imkânsızdır.

<!-- sim:sharelab -->

Toplama böyle kolaydır. Çarpma ve karşılaştırma ("hangisi büyük?") da yapılabilir, ama taraflar arasında daha çok mesajlaşma gerekir.

> **Gerçek hayatta:** Bazı şehirlerde şirketler, kadın ve erkek çalışanlar arasındaki maaş farkını ölçmek için maaş verilerini bu yöntemle birleştirdi. Hiçbir şirket kendi maaş tablosunu kimseye göstermedi, ama şehir genelindeki maaş farkı hesaplandı. Telefonlarda kullanılan federated learning'de de sunucunun tek tek telefonların güncellemelerini görmemesi için **secure aggregation** adlı bir SMPC yöntemi kullanılır.

## Hangisi ne zaman?

| | TEE | HE | SMPC | Federated learning | Differential privacy |
|---|---|---|---|---|---|
| **Neyi korur?** | Hesap sırasında veriyi, sunucunun sahibinden | Hesap sırasında veriyi, hesabı yapandan | Her tarafın verisini diğer taraflardan | Ham veriyi cihazda tutar | Sonuçtan kişiler hakkında çıkarım yapılmasını |
| **Kime güvenmek gerekir?** | Donanım üreticisine | Kimseye (sadece matematiğe) | Tarafların hepsinin birlikte hile yapmayacağına | Sunucuya (güncellemeleri görür) | Kimseye (ε ölçüsünde) |
| **Hız** | Neredeyse normal | Çok yavaş | Orta; çok mesajlaşma gerekir | Normal, ama iletişim yükü var | Normal |
| **Tipik kullanım** | Bulutta gizli model eğitimi ve tahmin | Şifreli tahmin, şifreli istatistik | Kurumlar arası ortak istatistik | Telefonlarda model eğitimi | İstatistik yayınlama, model eğitimi |

Gerçek sistemlerde bu araçlar birlikte kullanılır. Örnek: telefonlar modeli kendi verisiyle eğitir (federated learning), güncellemeler secure aggregation (SMPC) ile toplanır, toplanan güncellemeye gürültü eklenir (differential privacy).

## ML'de nerede karşına çıkar

| Yer | Hangi araç? |
|---|---|
| **Bulutta hassas veriyle model eğitimi** | TEE (confidential VM, confidential GPU) |
| **Şifreli tahmin (private inference)** | HE: müşteri verisini şifreli gönderir, şifreli cevap alır |
| **Bankalar arası ortak fraud tespiti** | SMPC ya da TEE |
| **Federated learning** | Secure aggregation (SMPC) |
| **Private set intersection** | SMPC: iki şirket ortak müşterilerini, diğer müşterileri göstermeden bulur |
| **Dil modeli hizmetleri** | TEE ile kullanıcı mesajlarının sunucuda bile okunamaması |

## Problemler ve çözümleri

**1. Sonuç tek başına sırrı açığa çıkarabilir.**
- *Tespit:* hesaplamaya katılan taraf sayısı çok az, ya da sonuç tek bir kişiye kadar daraltılabiliyor.
- *Çözüm:* en az üç (tercihen çok daha fazla) taraf olsun; sonuca differential privacy gürültüsü ekle; çok küçük grupları reddet.
- *Örnek:* sadece A ve B hastaneleri toplamı hesaplasaydı, sonuç 205 olurdu. A kendi 120'sini çıkarınca B'nin 85 olduğunu bulur. SMPC hesap sırasında veriyi korur, ama sonucun kendisinin ne söylediğini korumaz.

**2. Taraflar birlikte hile yapabilir (collusion).**
- *Tespit:* tüm sunucular aynı şirkete ya da aynı kişilere ait.
- *Çözüm:* sunucuları birbirinden bağımsız kurumlar işletsin.
- *Örnek:* yukarıdaki tabloda üç sunucu parçalarını birleştirirse A'nın 517 + 303 + 300 = 120 hastası hemen ortaya çıkar.

**3. HE çok yavaş ya da sonuç bozuk çıkıyor.**
- *Tespit:* tahmin saniyeler yerine dakikalar sürüyor; çok katmanlı modellerde sonuç anlamsızlaşıyor.
- *Çözüm:* modeli sadeleştir (daha az katman, ReLU yerine x² gibi basit fonksiyonlar), sadece gereken kısmı şifreli çalıştır, ya da TEE'ye geç.
- *Örnek:* lineer bir kredi skoru modeli (10 özellik, 10 çarpma + toplama) şifreli olarak rahatça çalışır; 50 katmanlı bir görüntü modeli çalışmaz.

**4. TEE'ye yan kanal saldırısı.**
- *Tespit:* saldırgan, odanın içini görmese de işlemcinin ne kadar sürede çalıştığını ya da belleğin hangi bölgesine eriştiğini ölçebilir.
- *Çözüm:* donanım ve yazılım güncellemelerini takip et; gizli veriye göre süresi değişmeyen ("constant-time") kod yaz; TEE'yi tek savunma olarak kullanma.
- *Örnek:* bir şifre kontrolü, ilk yanlış harfte hemen duruyorsa, saldırgan geçen süreyi ölçerek harfleri tek tek bulabilir.

**5. Attestation kontrol edilmiyor.**
- *Tespit:* veri, TEE'nin hangi kodu çalıştırdığına bakılmadan gönderiliyor.
- *Çözüm:* veri anahtarını sadece attestation raporu doğrulandıktan sonra ver.
- *Örnek:* kontrol olmazsa saldırgan, veriyi dışarı kopyalayan sahte bir kodu "güvenli oda" gibi gösterebilir.

## Python'da

```python
import random

# Additive secret sharing (mod M)
M = 1000
def share(x, k=3):
    parts = [random.randrange(M) for _ in range(k - 1)]
    parts.append((x - sum(parts)) % M)
    return parts

counts = {"A": 120, "B": 85, "C": 64}
shares = {h: share(v) for h, v in counts.items()}
server_totals = [sum(shares[h][j] for h in shares) % M for j in range(3)]
print(sum(server_totals) % M)        # 269

# Paillier (toplama yapan HE): pip install phe
from phe import paillier
pub, priv = paillier.generate_paillier_keypair()
ea, eb = pub.encrypt(12_000), pub.encrypt(9_000)
print(priv.decrypt(ea + eb))         # 21000 (bulut sadece ea + eb hesapladı)
print(priv.decrypt(ea * 3))          # 36000: şifreli sayıyı açık bir sayıyla çarpmak da mümkün

# CKKS ile şifreli lineer model: pip install tenseal
import tenseal as ts
ctx = ts.context(ts.SCHEME_TYPE.CKKS, poly_modulus_degree=8192, coeff_mod_bit_sizes=[60, 40, 40, 60])
ctx.global_scale = 2**40; ctx.generate_galois_keys()
x_enc = ts.ckks_vector(ctx, [0.5, 1.2, -0.3])   # müşteri verisi şifreli
w, b = [0.8, -0.1, 2.0], 0.4                     # sunucudaki model
score_enc = x_enc.dot(w) + b                     # sunucu şifreli skor hesaplar
print(score_enc.decrypt())                       # ≈ [0.08], sadece müşteri açabilir
```

## Sık yapılan hatalar

- **"Şifreli" demenin her şeyi çözdüğünü sanmak.** Disk şifrelemesi, hesap sırasında veriyi korumaz.
- **Bu araçları differential privacy yerine kullanmak.** Hesap gizli yapılsa bile, sonuç kişiler hakkında bilgi sızdırabilir. İkisi farklı soruları çözer.
- **HE'yi her probleme uygulamaya çalışmak.** Çoğu zaman TEE ya da SMPC daha pratiktir.
- **Kendi şifreleme kodunu yazmak.** Buradaki oyuncak örnekler anlamak içindir; gerçek kullanımda denenmiş kütüphaneler (Microsoft SEAL, OpenFHE, TenSEAL, phe, MP-SPDZ) kullanılmalıdır.

## Kendini test et

<details><summary><b>1. Mod 1000 ile çalışıyoruz. Gizli sayı 42, ilk iki parça 700 ve 500. Üçüncü parça nedir?</b></summary>

$42 - 700 - 500 = -1158$. 1000'in katlarını ekleyerek 0 ile 999 arasına getiriyoruz: $-1158 + 2000 = 842$. Kontrol: $700 + 500 + 842 = 2042$ → mod 1000 = **42**.
</details>

<details><summary><b>2. Bir hastane, hasta verisini bulutta işletmek istiyor ama bulut şirketine güvenmiyor. Hız da önemli. Hangi araç en uygun?</b></summary>

**TEE (confidential computing).** Bulut şirketi belleği okuyamaz ve hız kaybı azdır. HE de veriyi korurdu ama çok yavaş olurdu.
</details>

<details><summary><b>3. İki şirket, SMPC ile toplam çalışan sayılarını hesapladı: 500. Neden bu güvenli değil?</b></summary>

Sadece iki taraf var. Her şirket toplamdan kendi sayısını çıkarınca diğerinin sayısını bulur. SMPC hesap sırasında veriyi korur, sonucun ne söylediğini korumaz. Daha çok taraf ya da sonuca differential privacy gürültüsü gerekir.
</details>
