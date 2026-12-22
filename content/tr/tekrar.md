# Hızlı tekrar soruları

Bir konuyu okuyup anladığını sanmak ile o bilgiyi gerektiğinde kullanabilmek farklı şeylerdir. Bu sayfa, sitenin farklı bölümlerinden en sık karıştırılan noktaları kısa sorularla tekrar etmen için hazırlandı. Her sorunun cevabından sonra kısa bir açıklama ve konunun tam sayfasına bağlantı var.

> **Gerçek hayatta:** Bir dil öğrenirken kelime kartlarıyla çalışmak gibi. Kartın önünü görüp cevabı kendin hatırlamaya çalışmak, aynı kelimeyi on kez okumaktan çok daha kalıcıdır.

## Nasıl kullanmalı?

- **Önce cevapla, sonra bak.** Cevabı kendin hatırlamaya çalışmak (active recall) bilgiyi okumaktan çok daha iyi yerleştirir.
- **Aralıklı tekrar.** Yanlış yaptığın soruları 1 gün, 3 gün ve 1 hafta sonra tekrar çöz. Her doğru cevapta aralığı uzat.
- **Yanlışı konuya bağla.** Bir soruyu yanlış yaptıysan sadece doğru cevabı ezberleme; bağlantıdan konunun sayfasına gidip simülasyonla tekrar oyna.

<!-- sim:quizlab -->

## Sık karıştırılan on nokta

<details><summary>1. Accuracy %97. Model iyi mi?</summary>

Bilinemez. Pozitif oranı %3 ise herkese "negatif" diyen model de %97 alır. Precision, recall ve PR-AUC'ye bak. Bkz. [Confusion matrix](#confusion).
</details>

<details><summary>2. p = 0,03 ise H0'ın doğru olma olasılığı %3 mü?</summary>

Hayır. H0 doğru olsaydı bu kadar uç bir sonucu görme olasılığı %3'tür. Bkz. [Hipotez testinin mantığı](#hipotez-mantigi).
</details>

<details><summary>3. Train hatası %2, validation hatası %15. Ne yaparsın?</summary>

Overfitting. Daha çok veri, regularization, daha sade model, early stopping; leakage ihtimalini de kontrol et. Bkz. [Bias-variance](#bias-varyans).
</details>

<details><summary>4. Random forest'ta ölçekleme gerekir mi?</summary>

Hayır. Split yalnızca sıralamaya bakar; ölçekleme sıralamayı değiştirmez. Bkz. [Karar ağacı](#karar-agaci).
</details>

<details><summary>5. Merkezi limit teoremi neyin normal dağıldığını söyler?</summary>

Verinin değil, örneklem ortalamalarının. Bkz. [Merkezi limit teoremi](#merkezi-limit).
</details>

<details><summary>6. Standart sapma ile standart hata farkı nedir?</summary>

Standart sapma verinin, standart hata tahminin (ör. ortalamanın) yayılımıdır. SE = s / √n: s = 20 ve n = 100 ise SE = 2. Bkz. [Standart hata](#standart-hata).
</details>

<details><summary>7. ROC mu, PR mı?</summary>

Veri dengesizse ve pozitif sınıf önemliyse PR. Sınıflar dengeliyse ve iki tür hata da önemliyse ROC. Bkz. [ROC ve PR](#roc-pr).
</details>

<details><summary>8. Bagging ile boosting farkı nedir?</summary>

Bagging paralel kurulur ve varyansı düşürür (random forest). Boosting sıralı kurulur ve önceki modellerin hatalarını düzeltir (XGBoost). Bkz. [Boosting](#boosting).
</details>

<details><summary>9. Bir değişkenin VIF'i 15. Ne yaparsın?</summary>

Amaç yalnızca tahminse sorun olmayabilir. Katsayıların yorumu gerekiyorsa ilişkili değişkenlerden birini çıkar, birleştir ya da Ridge kullan. Bkz. [Model seçimi](#model-secimi).
</details>

<details><summary>10. RAG mı, fine-tuning mi?</summary>

Bilgi değişiyorsa RAG, davranış ya da üslup değişecekse fine-tuning. Bkz. [RAG](#rag) ve [LLM uyarlama](#llm-uyarlama).
</details>
