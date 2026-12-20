## Bir sabah, bir kahve dükkânı

Bir kahve zincirinin sahibisin. Elinde binlerce satış fişi, sadakat kartı kayıtları ve uygulama girişleri var. Kafanda da sorular: *Yarın kaç kruvasan pişirmeliyim? Hangi müşterilerim beni bırakmak üzere? Yeni şubeyi nereye açmalıyım?*

**Data science**, bu tür soruları data kullanarak cevaplama işidir. Ham kayıtları alır, temizler, içindeki örüntüyü bulur ve sonunda bir **karar** ya da **tahmin** üretir. Ortada bir karar yoksa yapılan iş ne kadar havalı olursa olsun data science değil, sadece süslü bir hesaplamadır.

Bunu yapabilmek için üç farklı beceri bir araya gelir:

<!-- fig:venn -->

- **Math & statistics:** belirsizliği ölçmek, "bu fark tesadüf mü?" sorusunu cevaplamak.
- **Programming:** milyonlarca satırı işlemek, modelleri kurmak, sonuçları otomatikleştirmek.
- **Domain knowledge:** hangi sorunun önemli olduğunu, hangi sonucun saçma olduğunu bilmek. Kahve işini bilmeyen biri "yağmurlu günlerde sıcak içecek satışı artıyor" bulgusunu keşif sanabilir.

Sadece programming + domain knowledge olup istatistik eksik kalırsa **danger zone** oluşur: kod çalışır, grafikler güzel görünür ama sonuçlar tesadüfe dayanıyor olabilir.

## Data ile çalışan roller

| Rol | Ana sorusu | Tipik çıktısı |
|---|---|---|
| Data analyst | Ne oldu, neden oldu? | Dashboard, rapor |
| Data scientist | Ne olacak, ne yapmalıyız? | Model, deney sonucu, öneri |
| Data engineer | Data doğru ve zamanında akıyor mu? | Data pipeline, data warehouse |
| ML engineer | Model güvenilir şekilde canlıda çalışıyor mu? | API, deployment, monitoring |

Gerçek hayatta çizgiler bulanık; küçük şirketlerde bir kişi bu rollerin hepsini üstlenir.

## İki yönlü akıl yürütme: probability ve statistics

Bütün müşterilerini (**population**) asla tam göremezsin; gördüğün, bir kısmıdır (**sample**). İki farklı soru sorulabilir:

<!-- fig:infer -->

- **Probability (tümdengelim):** Population'ı biliyorum, sample'da ne görmeyi beklerim? *"Müşterilerin %30'u latte içiyorsa, 10 kişilik grupta hiç latte içen olmama ihtimali nedir?"*
- **Statistics / inference (tümevarım):** Sample'ı gördüm, population hakkında ne söyleyebilirim? *"Bugün gelen 200 kişiden 64'ü latte aldı. Bütün müşterilerimin ne kadarı latte seviyor?"*

Data science'ın günlük işi çoğunlukla ikincisidir: küçük bir pencereden bakıp büyük resim hakkında konuşmak. Bu yüzden istatistik hiçbir zaman %100 kesinlik vermez, **belirsizliği ölçer**. "Kanıtladı" yerine "destekliyor", "işaret ediyor" demek daha dürüsttür.

## Bir proje nasıl ilerler?

Data science projeleri düz bir çizgide değil, bir döngüde ilerler. En yaygın çerçeve **CRISP-DM**'dir. Kahve zinciri örneği üzerinden her adıma tıkla:

<!-- sim -->

Bu döngüden çıkan üç altın kural:

1. **Başarı metriğini data toplamadan önce belirle.** "İyi bir model" değil, "churn edenlerin %60'ını, bütçeyi aşmadan yakalayan model". Metrik sonradan seçilirse, insan farkında olmadan işine gelen metriği seçer.
2. **Her zaman bir baseline ile başla.** "30 gündür gelmeyen gider" gibi basit bir kural bile karmaşık bir modelin geçmesi gereken çıtadır. Baseline'ı geçemeyen model işe yaramaz.
3. **Garbage in, garbage out.** Zamanın büyük kısmı data'yı hazırlamaya gider ve gitmelidir. En gelişmiş model bile hatalı, eksik veya yanlı data'dan doğru sonuç çıkaramaz.

## Kendini test et

<details><summary><b>1. "Geçen ay satışlar neden düştü?" sorusu daha çok hangi rolün işidir?</b></summary>

Data analyst. Geçmişte ne olduğunu açıklamaya odaklanır. "Gelecek ay hangi müşteriler gidecek?" sorusu ise data scientist'in işidir.
</details>

<details><summary><b>2. 500 müşteriyle yapılan anketten bütün müşteriler hakkında sonuç çıkarmak probability mi, statistics mi?</b></summary>

Statistics (inference). Sample'dan population'a gidiyoruz.
</details>

<details><summary><b>3. Model %95 accuracy verdi ama iş birimi memnun değil. Hangi adım muhtemelen eksik yapıldı?</b></summary>

Business understanding. Başarı metriği işin gerçek hedefiyle eşleşmiyor olabilir. Örneğin müşterilerin %95'i zaten churn etmiyorsa, herkese "kalacak" diyen model de %95 accuracy alır.
</details>
