## Neden bu konu?

Veri, insanlar hakkındadır. Bir modelin kararı birinin kredi alıp alamayacağını, işe çağrılıp çağrılmayacağını, hangi haberleri göreceğini belirleyebilir. Teknik olarak kusursuz bir proje bile insanlara zarar verebilir: izinsiz toplanmış bir veriyle, geçmişteki ayrımcılığı tekrar eden bir modelle ya da yanıltıcı bir grafikle. Bu konu, her projenin başında ve sonunda sorulması gereken soruları toplar.

> **Gerçek hayatta:** Bir eczacı, sana ilaç verirken sadece "bu ilaç bu hastalığa iyi gelir mi?" diye düşünmez. "Bu kişi başka hangi ilaçları kullanıyor, reçete gerçekten onun mu, bu bilgiyi kimseyle paylaşmamalıyım" diye de düşünür. Data scientist'in sorumluluğu da modelin doğruluğuyla bitmez.

## Kişisel veri ve izin

**Kişisel veri**, bir kişiyi doğrudan ya da dolaylı olarak tanımlayabilen her bilgidir: ad, telefon, e-posta, ama aynı zamanda konum geçmişi, cihaz kimliği, IP adresi. **Özel nitelikli (hassas) veri** daha sıkı korunur: sağlık, din, etnik köken, biyometrik veri, siyasi görüş gibi.

Türkiye'de KVKK (6698 sayılı Kişisel Verilerin Korunması Kanunu), Avrupa'da GDPR bu alanı düzenler. Hukuki ayrıntılar için her zaman bir uzmana danış; ama bir data scientist'in bilmesi gereken temel ilkeler şunlardır:

| İlke | Anlamı | Pratikte |
|---|---|---|
| **Hukuka uygunluk ve açıklık** | Veriyi neden işlediğini kişiye söyle | Aydınlatma metni, gerektiğinde açık rıza |
| **Amaçla sınırlılık** | Veriyi topladığın amaç dışında kullanma | Fatura için toplanan adresi izinsiz pazarlamada kullanma |
| **Veri minimizasyonu** | Sadece gerekeni topla | Yaş grubu yetiyorsa doğum tarihi isteme |
| **Doğruluk** | Veriyi güncel ve doğru tut | Düzeltme taleplerine bir süreç |
| **Saklama süresi** | Gerekenden uzun tutma | Silme ve anonimleştirme takvimi |
| **Güvenlik** | Yetkisiz erişime karşı koru | Erişim kontrolü, şifreleme, loglama |
| **Kişinin hakları** | Erişim, düzeltme, silme, itiraz | Bir müşteri "verimi silin" dediğinde bunu yapabiliyor musun? |

## Anonymization ve pseudonymization

- **Pseudonymization:** Adı bir kodla değiştirmek (Ayşe → K-1042). Anahtar tablosu olan biri kişiyi geri bulabilir; veri hâlâ kişisel veridir.
- **Anonymization:** Kişiyi **makul çabayla hiç kimsenin** geri tanıyamayacağı hâle getirmek.

Anonymization sanıldığından zordur. Adı silmek yetmez: posta kodu, doğum tarihi ve cinsiyetin birleşimi, bir nüfusta insanların büyük çoğunluğunu tek başına tanımlayabilir. Bu bilgileri başka bir veriyle (örneğin seçmen listesiyle) eşleştiren biri, "anonim" sağlık kayıtlarını kişilere bağlayabilir. Bu riske **re-identification** denir.

Kullanılan teknikler: genelleştirme (yaş yerine yaş grubu, tam adres yerine il), nadir kombinasyonları bastırma (k-anonymity: her kombinasyonda en az k kişi olsun), gürültü ekleme (differential privacy, Privacy bölümünde ayrıntılı).

> **Gerçek hayatta:** Küçük bir ilçede "45 yaşında, kadın, kardiyolog" bilgisi tek bir kişiyi gösterebilir. İsmi yazmasan da herkes kim olduğunu bilir. Anonim bir veri seti yayınlamadan önce "bu kombinasyonda kaç kişi var?" diye sormak gerekir.

## Bias ve fairness: kısa bir bakış

Bir model, geçmişin verisinden öğrenir; geçmiş adaletsizse model de adaletsizliği öğrenir ve hatta büyütebilir. Ayrıca bazı gruplar hakkında daha az veri olduğu için model o gruplarda daha çok hata yapabilir.

"Adil" kelimesinin tek bir matematiksel tanımı yoktur. İki yaygın tanım:

- **Demographic parity:** her grupta onay oranı eşit olsun.
- **Equal opportunity:** her grupta, "hak eden" (örneğin krediyi ödeyecek) kişilerin onaylanma oranı (TPR) eşit olsun.

Gruplar arasında temel oranlar farklıysa bu tanımlar genelde **aynı anda sağlanamaz**. Aşağıdaki simülasyonda bunu gör.

<!-- sim:fairness0 -->

Herkese aynı eşiği (0,55) uygulamak tarafsız görünür. Ama bu örnekte ödeyecek kişilerin Grup A'da yaklaşık %80'i, Grup B'de ise ancak %55'i onaylanıyor. Hangi tanımın seçileceği teknik bir karar değildir: hukuk, iş ve etkilenen insanlarla birlikte verilmelidir. Ayrıntılar Privacy, fairness ve security bölümünde.

## Yanıltıcı analiz: veriyle yalan söylemenin yolları

Etik sadece veri toplamakla ilgili değildir; sonuçları nasıl sunduğun da etik bir sorudur.

**Yanıltıcı grafikler:**

- Y eksenini sıfırdan başlatmayıp %2'lik bir farkı dev bir uçurum gibi göstermek.
- Sadece işine gelen zaman aralığını seçmek.
- Alan ve hacimleri yanlış ölçeklemek (3D pasta grafikleri).

**p-hacking ve cherry picking:**

- 20 farklı test yapıp sadece "anlamlı" çıkanı raporlamak. %5 eşiğiyle, hiçbir gerçek etki olmasa bile 20 testten birinin şans eseri anlamlı çıkması beklenir.
- Sonuç "anlamlı" olana kadar veri toplamaya devam edip orada durmak.
- Outlier'ları sonuç istenen yöne gidene kadar çıkarıp eklemek.

> **Gerçek hayatta:** Bir enerji içeceği firması "ürünümüz konsantrasyonu artırıyor" diyor. Arka planda 15 farklı ölçüm (dikkat, hafıza, tepki süresi…) yapılmış, sadece biri anlamlı çıkmış ve reklamda o kullanılıyor. Diğer 14'ü hiç anılmıyor.

## Sorunlar: nasıl fark edilir, nasıl çözülür?

**1. Veri, toplandığı amacın dışında kullanılıyor.**
- *Fark etme:* "bu veriyi toplarken kişilere ne söyledik?" sorusunun cevabı yeni kullanımı kapsamıyor.
- *Çözüm:* veri envanteri ve amaç kaydı tut; yeni kullanım için hukuk birimine danış, gerekirse yeni izin al ya da anonimleştir.

**2. "Anonim" veri aslında tanımlanabilir.**
- *Fark etme:* quasi-identifier'ların (yaş, cinsiyet, posta kodu, meslek) kombinasyonlarını say; tek kişilik kombinasyonlar var mı?
- *Çözüm:* genelleştirme, nadir kombinasyonları bastırma (k-anonymity), gürültü ekleme (differential privacy), erişimi sınırlama.

**3. Model bir grupta sistematik olarak daha kötü.**
- *Fark etme:* metric'leri (accuracy, TPR, FPR, calibration) **gruplara ayırarak** raporla; tek bir ortalama farkları gizler.
- *Çözüm:* o grup için daha fazla ve daha iyi veri; problemli feature'ları incele (proxy değişkenler: posta kodu etnik kökene vekil olabilir); fairness kısıtları ya da grup bazlı eşikler (hukuki çerçeve içinde); insan denetimi.

**4. Çok sayıda test, tek bir "başarılı" sonuç.**
- *Fark etme:* kaç test yapıldığı raporlanmamış; analizden önce bir plan yok.
- *Çözüm:* analiz planını önceden yaz (pre-registration); bütün testleri raporla; multiple testing düzeltmesi (Bonferroni, FDR; Hypothesis testing bölümünde).

## Her proje için kısa etik kontrol listesi

1. Bu veriyi toplamak ve bu amaçla kullanmak için yasal dayanağımız ve kişilerin bilgisi var mı?
2. Gerçekten gereken en az veriyi mi kullanıyoruz?
3. Veri kimin hakkında eksik, model kimin için daha az doğru olabilir?
4. Model yanılırsa kim, nasıl etkilenir? İtiraz etme yolu var mı?
5. Sonuçları anlatırken belirsizliği ve sınırlamaları açıkça söylüyor muyuz?
6. Bu projeyi etkilenen kişilere açıklamaktan çekinir miydik?

## Sık yapılan hatalar

- **Etiği projenin sonuna bırakmak.** Veri toplandıktan ve model kurulduktan sonra düzeltmek çok daha pahalıdır.
- **"Hassas sütunu çıkardım, model artık tarafsız" sanmak.** Diğer sütunlar (posta kodu, okul, alışveriş geçmişi) aynı bilgiyi taşıyabilir.
- **"Yasal" ile "etik"i aynı saymak.** Yasal bir uygulama da insanlara zarar verebilir.

## Kendini test et

<details><summary><b>1. Bir şirket, müşteri listesindeki adları silip yerine rastgele kodlar koyuyor ve veriyi bir iş ortağıyla paylaşıyor. Kod-ad eşleştirme tablosunu kendisi saklıyor. Bu veri anonim mi?</b></summary>

Hayır, pseudonymized. Eşleştirme tablosuyla kişiler geri bulunabilir; ayrıca diğer sütunlar (adres, doğum tarihi) da kişiyi tanımlayabilir. Veri hâlâ kişisel veridir ve paylaşımı buna göre değerlendirilmelidir.
</details>

<details><summary><b>2. Bir işe alım modeli, cinsiyet sütunu kullanılmadan eğitildi ama yine de kadın adaylara daha düşük skor veriyor. Nasıl olabilir?</b></summary>

Proxy değişkenler: belirli okullar, kulüpler, hobiler ya da kariyer boşlukları cinsiyetle ilişkili olabilir. Model geçmiş işe alım kararlarını taklit ediyorsa, o kararlardaki eğilimi bu vekil değişkenler üzerinden öğrenir.
</details>

<details><summary><b>3. Bir analist 20 farklı müşteri segmentinde A/B testi yapıyor ve birinde p = 0,03 buluyor. Raporda sadece bu segmenti "kampanya bu segmentte işe yarıyor" diye sunuyor. Sorun ne?</b></summary>

Multiple testing / p-hacking. Hiçbir gerçek etki olmasa bile 20 testten yaklaşık birinin p < 0,05 çıkması beklenir. Bütün testler raporlanmalı, multiple testing düzeltmesi yapılmalı ve bulunan sonuç yeni bir testle doğrulanmalı.
</details>
