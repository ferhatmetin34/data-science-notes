## Bu konu neden var?

Supervised learning'de her örnek için doğru cevap verilir: bu e-posta spam, bu müşteri ayrılacak. Birçok problemde ise böyle bir etiket yoktur; yalnızca bir dizi kararın **sonunda** ne kadar iyi bir sonuca varıldığı bilinir. Satranç oynayan bir program her hamlede "doğru hamle buydu" bilgisini almaz, oyunun sonunda kazanır ya da kaybeder. Bir depo robotu, bir fiyatlandırma sistemi ya da bir müşteriye hangi sırayla teklif gösterileceğine karar veren bir kampanya motoru da aynı yapıdadır: bugünkü karar yarınki durumu değiştirir ve ödül gecikmeli gelir. **Reinforcement learning** (RL, pekiştirmeli öğrenme), bir **ajanın** (agent) bir **ortamla** (environment) etkileşerek, deneme yanılma yoluyla uzun vadede toplam ödülü en büyükleyen davranışı öğrenmesidir. Bu sayfa, RL'nin matematiksel çerçevesini (Markov decision process), Bellman denklemlerini, bunlardan doğan algoritmaları (value iteration, Q-learning, SARSA, policy gradient) ve RL'nin ne zaman işe yarayıp ne zaman yaramadığını anlatıyor.

**Kısaca:** RL, doğru cevabın verilmediği, kararların sonraki durumları etkilediği ve ödülün gecikmeli geldiği problemlerde, deneme yanılmayla uzun vadeli toplam ödülü en büyükleyen bir karar kuralı (politika) öğrenir.

## Ajan, ortam ve ödül

RL'deki etkileşim bir döngüdür. Ajan her $t$ anında ortamın **durumunu** (state) $s_t$ görür, bir **eylem** (action) $a_t$ seçer; ortam bu eyleme bir **ödül** (reward) $r_{t+1}$ ve yeni bir durum $s_{t+1}$ ile cevap verir.

<svg viewBox="0 0 440 170" width="100%" style="max-width:520px" role="img" aria-label="Ajan ve ortam döngüsü: ajan eylem seçer, ortam ödül ve yeni durum verir">
<rect x="30" y="55" width="120" height="60" rx="10" fill="#1c7ed6" fill-opacity=".15" stroke="#1c7ed6"/><text x="90" y="82" font-size="14" text-anchor="middle" fill="currentColor">Ajan</text><text x="90" y="100" font-size="11" text-anchor="middle" fill="currentColor">politika π(a | s)</text>
<rect x="290" y="55" width="120" height="60" rx="10" fill="#2f9e44" fill-opacity=".15" stroke="#2f9e44"/><text x="350" y="82" font-size="14" text-anchor="middle" fill="currentColor">Ortam</text><text x="350" y="100" font-size="11" text-anchor="middle" fill="currentColor">P(s′ | s, a), R</text>
<path d="M150 70 Q220 20 290 70" fill="none" stroke="currentColor" stroke-width="1.5" marker-end="url(#rlok)"/><text x="220" y="36" font-size="12" text-anchor="middle" fill="currentColor">eylem aₜ</text>
<path d="M290 100 Q220 150 150 100" fill="none" stroke="currentColor" stroke-width="1.5" marker-end="url(#rlok)"/><text x="220" y="148" font-size="12" text-anchor="middle" fill="currentColor">ödül rₜ₊₁ ve yeni durum sₜ₊₁</text>
<defs><marker id="rlok" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="currentColor"/></marker></defs>
</svg>

Ajanın amacı tek bir ödülü değil, gelecekteki ödüllerin toplamını en büyüklemektir. Bu toplama **return** denir:

$$G_t = r_{t+1} + \gamma\, r_{t+2} + \gamma^2 r_{t+3} + \dots = \sum_{k=0}^{\infty} \gamma^k\, r_{t+k+1}$$

**Terimler:**
- $G_t$: $t$ anından sonra toplanacak indirimli toplam ödül (return).
- $r_{t+k+1}$: $k$ adım sonra alınacak ödül.
- $\gamma \in [0, 1)$: **discount factor** (indirim oranı). Gelecekteki ödülün bugünkü değerini belirler: $\gamma = 0$ ise ajan yalnızca bir sonraki ödülü önemser, $\gamma$ 1'e yaklaştıkça uzak gelecek de bugünkü kadar önem kazanır. Finanstaki iskonto oranıyla aynı fikirdir ve $\gamma < 1$ sonsuz toplamın sonlu kalmasını da sağlar.

Ajanın davranışı bir **policy** (politika) $\pi(a \mid s)$ ile tanımlanır: $s$ durumunda $a$ eylemini seçme olasılığı. Deterministik bir politika her duruma tek bir eylem atar. RL'nin hedefi, beklenen return'ü en büyükleyen politikayı bulmaktır.

**Kısaca:** Ajan durumları görür, eylem seçer ve ödül alır; amacı indirimli toplam ödül olan return'ü en büyükleyen politikayı öğrenmektir ve $\gamma$ ne kadar uzağı önemsediğini belirler.

## Markov decision process ve değer fonksiyonları

Bu etkileşimin matematiksel modeli **Markov decision process** (MDP) olarak adlandırılır ve beş parçadan oluşur: durumlar kümesi $\mathcal S$, eylemler kümesi $\mathcal A$, geçiş olasılıkları $P(s' \mid s, a)$, ödül fonksiyonu $R(s, a, s')$ ve $\gamma$. "Markov" kelimesi, geleceğin yalnızca bugünkü duruma ve eyleme bağlı olduğunu, geçmişin bunun ötesinde bilgi taşımadığını söyler; bu, [Markov zincirleri](#markov) sayfasındaki varsayımın eylemli hâlidir.

Bir politikanın ne kadar iyi olduğunu iki **value function** ile ölçeriz:

$$V^\pi(s) = \mathbb E_\pi\big[G_t \mid s_t = s\big], \qquad Q^\pi(s, a) = \mathbb E_\pi\big[G_t \mid s_t = s,\; a_t = a\big]$$

**Terimler:**
- $V^\pi(s)$: **state value**; $s$ durumundan başlayıp $\pi$ politikasını izlersek beklenen return.
- $Q^\pi(s, a)$: **action value**; $s$ durumunda önce $a$ eylemini yapıp sonra $\pi$'yi izlersek beklenen return.
- $\mathbb E_\pi$: hem politikanın hem ortamın rastlantısallığı üzerinden beklenen değer.

$Q$ fonksiyonu pratikte daha kullanışlıdır: elimizde $Q$ varsa, her durumda en büyük $Q$ değerli eylemi seçerek ortamın modelini bilmeden karar verebiliriz.

Return'ün kendini tekrarlayan bir yapısı vardır: $G_t = r_{t+1} + \gamma G_{t+1}$. Beklenen değer alınınca **Bellman denklemleri** çıkar. En iyi politikanın değerleri için:

$$V^*(s) = \max_{a} \sum_{s'} P(s' \mid s, a)\big[R(s, a, s') + \gamma\, V^*(s')\big], \qquad Q^*(s, a) = \sum_{s'} P(s' \mid s, a)\big[R(s, a, s') + \gamma \max_{a'} Q^*(s', a')\big]$$

**Terimler:**
- $V^*$, $Q^*$: en iyi (optimal) politikanın değer fonksiyonları.
- $\max_a$: en iyi eylemi seçmek; denklem "bugünkü en iyi değer, en iyi eylemin anlık ödülü artı ulaşılan durumun indirimli en iyi değeridir" der.
- $\sum_{s'} P(s' \mid s, a)[\dots]$: ortam rastlantısal ise olası sonraki durumların ortalaması.

Bellman denklemi büyük bir problemi tek adımlık bir karara ve "geri kalanın değerine" böler; bu, [dinamik programlamanın](#optimizasyon) temel ilkesidir (Bellman'ın optimallik ilkesi). En iyi politika da buradan doğrudan okunur: $\pi^*(s) = \arg\max_a Q^*(s, a)$.

**Kısaca:** MDP; durumlar, eylemler, geçiş olasılıkları, ödüller ve $\gamma$'dan oluşur. Değer fonksiyonları bir durumun ya da eylemin uzun vadeli değeridir ve Bellman denklemi bu değeri "anlık ödül artı sonraki durumun indirimli değeri" olarak yazar.

## Model biliniyorsa: value iteration

Geçiş olasılıkları ve ödüller biliniyorsa Bellman denklemi doğrudan çözülebilir. **Value iteration**, herhangi bir başlangıç değerinden başlayıp Bellman denklemini bir güncelleme kuralı olarak tekrar tekrar uygular: $V_{k+1}(s) \leftarrow \max_a \sum_{s'} P(s' \mid s, a)[R + \gamma V_k(s')]$. Bu güncelleme $\gamma < 1$ iken bir **contraction**'dır: iki değer tahmini arasındaki en büyük fark her adımda en az $\gamma$ katına iner. Bu yüzden başlangıç ne olursa olsun tek bir sabit noktaya, $V^*$'a yakınsar. **Policy iteration** ise iki adımı sırayla yapar: mevcut politikanın değerini hesaplar (policy evaluation), sonra her durumda bu değerlere göre en iyi eylemi seçerek politikayı iyileştirir (policy improvement); politika değişmeyince durur.

**Çözümlü örnek.** Üç odalı bir koridor düşünelim; 3. odanın sağında çıkış var. Her odada sola ya da sağa gidilebilir; her hareket $-1$ ödül verir, 3. odadan çıkışa geçmek $+10$ verir ve oyun biter. 1. odada sola gitmek duvara çarpıp yerinde kalmaktır. $\gamma = 0{,}9$ ve başlangıçta bütün değerler 0'dır.

<svg viewBox="0 0 440 120" width="100%" style="max-width:520px" role="img" aria-label="Üç odalı koridor, çıkış ve yakınsamış durum değerleri">
<rect x="20" y="30" width="90" height="50" fill="none" stroke="currentColor"/><rect x="110" y="30" width="90" height="50" fill="none" stroke="currentColor"/><rect x="200" y="30" width="90" height="50" fill="none" stroke="currentColor"/>
<rect x="310" y="30" width="90" height="50" rx="8" fill="#2f9e44" fill-opacity=".2" stroke="#2f9e44"/>
<text x="65" y="22" font-size="12" text-anchor="middle" fill="currentColor">oda 1</text><text x="155" y="22" font-size="12" text-anchor="middle" fill="currentColor">oda 2</text><text x="245" y="22" font-size="12" text-anchor="middle" fill="currentColor">oda 3</text><text x="355" y="22" font-size="12" text-anchor="middle" fill="currentColor">çıkış</text>
<text x="65" y="60" font-size="14" text-anchor="middle" fill="#1c7ed6">V = 6,2</text><text x="155" y="60" font-size="14" text-anchor="middle" fill="#1c7ed6">V = 8</text><text x="245" y="60" font-size="14" text-anchor="middle" fill="#1c7ed6">V = 10</text><text x="355" y="60" font-size="14" text-anchor="middle" fill="#2f9e44">+10</text>
<text x="65" y="100" font-size="18" text-anchor="middle" fill="currentColor">→</text><text x="155" y="100" font-size="18" text-anchor="middle" fill="currentColor">→</text><text x="245" y="100" font-size="18" text-anchor="middle" fill="currentColor">→</text>
<text x="300" y="112" font-size="11" text-anchor="middle" fill="currentColor">her hareket −1</text>
</svg>

Her iterasyonda her oda için iki eylemin değeri hesaplanır ve büyük olan seçilir. Örneğin 2. iterasyonda 2. oda için: sağa gitmek $-1 + 0{,}9 \times V_1(\text{oda } 3) = -1 + 0{,}9 \times 10 = 8$; sola gitmek $-1 + 0{,}9 \times V_1(\text{oda } 1) = -1 + 0{,}9 \times (-1) = -1{,}9$. Büyük olan 8'dir.

| iterasyon | V(oda 1) | V(oda 2) | V(oda 3) | ne oldu? |
|---|---|---|---|---|
| 0 | 0 | 0 | 0 | başlangıç |
| 1 | $-1$ | $-1$ | **10** | yalnızca 3. oda çıkışın ödülünü "görür" |
| 2 | $-1{,}9$ | **8** | 10 | 2. oda, 3. odanın değerini öğrenir: $-1 + 0{,}9 \times 10$ |
| 3 | **6,2** | 8 | 10 | 1. oda, 2. odanın değerini öğrenir: $-1 + 0{,}9 \times 8$ |
| 4 | 6,2 | 8 | 10 | değişiklik yok: yakınsadı |

Tablo value iteration'ın nasıl çalıştığını gösteriyor: çıkışın ödülü her iterasyonda bir oda geriye yayılıyor. Bu yayılmaya **backup** denir. En iyi politika her odada "sağa git"tir ve 1. odanın değeri $-1 - 0{,}9 + 0{,}81 \times 10 = 6{,}2$, yani iki hareketin maliyeti ve indirimli çıkış ödülüdür.

**Kısaca:** Model biliniyorsa value iteration, Bellman denklemini tekrar tekrar uygulayarak ödülü durumlar arasında geriye yayar ve $\gamma < 1$ olduğu için en iyi değer fonksiyonuna yakınsar.

## $\gamma$ ne değiştirir?

$\gamma$ yalnızca teknik bir parametre değil, ajanın sabrını tanımlayan bir tercihtir. Başlangıç noktasının 2 adım solunda $+1$, 6 adım sağında $+10$ ödül olan bir koridor düşünelim; hareketler ücretsiz. Sola gitmenin değeri $\gamma \cdot 1$, sağa gitmenin değeri $\gamma^5 \cdot 10$'dur ve $\gamma^4 = 0{,}1$, yani $\gamma \approx 0{,}562$'de eşitlenir.

| $\gamma$ | sola gitmenin değeri | sağa gitmenin değeri | ajanın seçimi |
|---|---|---|---|
| 0,3 | 0,300 | 0,027 | sola, yakındaki $+1$ |
| 0,5 | 0,500 | 0,312 | sola |
| 0,55 | 0,550 | 0,503 | sola |
| 0,6 | 0,600 | 0,778 | sağa, uzaktaki $+10$ |
| 0,9 | 4,783 | 5,905 | sağa |

Düşük $\gamma$ ile ajan aceleci davranır ve yakındaki küçük ödülü alır; yüksek $\gamma$ ile beklemeye değer bulur. ($\gamma = 0{,}9$'da sola gitmenin değeri 1'den büyüktür, çünkü sola bir adım atan ajan oradan da en iyisini yapıp sağdaki $+10$'a döner.) Uygulamada $\gamma$ genellikle 0,9 ile 0,999 arasında seçilir; çok yüksek $\gamma$ öğrenmeyi yavaşlatır ve değer tahminlerinin varyansını artırır.

**Kısaca:** $\gamma$ ajanın sabrıdır: küçük $\gamma$ yakın ve küçük ödülü, büyük $\gamma$ uzak ve büyük ödülü tercih ettirir.

## Model bilinmiyorsa: TD learning, Q-learning ve SARSA

Gerçek problemlerin çoğunda $P$ ve $R$ bilinmez; ajan yalnızca deneyim toplayabilir. **Model-free** yöntemler, Bellman denklemindeki beklenen değeri gerçek deneyimden gelen örneklerle değiştirir. **Monte Carlo** yöntemleri bir bölüm (episode) bitene kadar bekler ve gerçek return'ü kullanır; yansızdır ama varyansı yüksektir. **Temporal difference** (TD) yöntemleri ise tek bir adımdan sonra günceller ve sonraki durumun **tahmini** değerini kullanır (bootstrapping): biraz yanlı ama çok daha düşük varyanslıdır ve bölüm bitmeden öğrenir.

En bilinen TD yöntemi **Q-learning**'dir (Watkins, 1989). Her $(s, a, r, s')$ geçişinden sonra:

$$Q(s, a) \leftarrow Q(s, a) + \alpha\,\Big[\underbrace{r + \gamma \max_{a'} Q(s', a')}_{\text{TD hedefi}} - Q(s, a)\Big]$$

**Terimler:**
- $Q(s, a)$: o ana kadarki eylem değeri tahmini.
- $r$: geçişte alınan ödül; $s'$: ulaşılan durum.
- $r + \gamma \max_{a'} Q(s', a')$: **TD target**; Bellman optimallik denkleminin tek bir örnekle tahmini.
- Köşeli parantezin içi: **TD error** $\delta$; tahminin, yeni bilgiyle ne kadar şaşırdığı.
- $\alpha \in (0, 1]$: **learning rate**; tahminin hedefe doğru ne kadar kaydırılacağı.

**SARSA** aynı güncellemeyi bir farkla yapar: hedefte $\max_{a'} Q(s', a')$ yerine ajanın $s'$'de **gerçekten seçtiği** eylemin değeri $Q(s', a')$ kullanılır. Adı da güncellemede kullanılan beşliden gelir: $(s, a, r, s', a')$.

Bu küçük fark iki farklı soruya cevap verir. Ajan keşif yapmak için zaman zaman rastgele eylem seçer (**ε-greedy**: $\varepsilon$ olasılıkla rastgele, $1 - \varepsilon$ olasılıkla en iyi bilinen eylem; [multi-armed bandits](#bandit) sayfasındaki keşif ve sömürü dengesi). Q-learning, hedefte max kullandığı için keşif yapmayan en iyi politikanın değerini öğrenir; buna **off-policy** denir. SARSA ise keşif dahil gerçekten izlediği politikanın değerini öğrenir; buna **on-policy** denir.

**Çözümlü örnek.** Bir geçişte $Q(s, a) = 2$, alınan ödül $r = -1$, $\gamma = 0{,}9$, $\alpha = 0{,}5$ olsun. Sonraki durumda en iyi eylemin değeri 5, ama ajan ε-greedy ile rastgele bir eylem seçti ve o eylemin değeri $-20$ (örneğin uçuruma doğru bir adım).

| adım | Q-learning | SARSA |
|---|---|---|
| sonraki durumun kullanılan değeri | $\max_{a'} Q(s', a') = 5$ | seçilen eylemin değeri $Q(s', a') = -20$ |
| TD hedefi $r + \gamma \cdot$ değer | $-1 + 0{,}9 \times 5 = 3{,}5$ | $-1 + 0{,}9 \times (-20) = -19$ |
| TD hatası $\delta$ = hedef $- Q(s, a)$ | $3{,}5 - 2 = 1{,}5$ | $-19 - 2 = -21$ |
| yeni $Q(s, a) = 2 + 0{,}5\,\delta$ | **2,75** | **$-8{,}5$** |

Q-learning "sonraki durumda en iyisini yaparım" diye iyimser kalır ve $Q$'yu artırır. SARSA "sonraki durumda bazen kötü bir eylem seçiyorum" bilgisini hesaba katar ve $Q$'yu düşürür. Tehlikeli bir bölgenin yakınında bu fark davranışı belirler.

**Cliff walking.** Sutton ve Barto'nun klasik örneğinde ajan 4 × 12 bir ızgarada sol alttan sağ alta gider; alt sıradaki uçuruma düşmek $-100$ ödül verir ve başa döndürür.

<svg viewBox="0 0 492 196" width="100%" style="max-width:600px" role="img" aria-label="Cliff walking ızgarası: Q-learning uçurumun kenarından, SARSA üst sıradan gidiyor">
<g stroke="currentColor" stroke-opacity=".3" fill="none">
<rect x="6" y="6" width="480" height="160"/>
<line x1="6" y1="46" x2="486" y2="46"/><line x1="6" y1="86" x2="486" y2="86"/><line x1="6" y1="126" x2="486" y2="126"/>
<line x1="46" y1="6" x2="46" y2="166"/><line x1="86" y1="6" x2="86" y2="166"/><line x1="126" y1="6" x2="126" y2="166"/><line x1="166" y1="6" x2="166" y2="166"/><line x1="206" y1="6" x2="206" y2="166"/><line x1="246" y1="6" x2="246" y2="166"/><line x1="286" y1="6" x2="286" y2="166"/><line x1="326" y1="6" x2="326" y2="166"/><line x1="366" y1="6" x2="366" y2="166"/><line x1="406" y1="6" x2="406" y2="166"/><line x1="446" y1="6" x2="446" y2="166"/>
</g>
<rect x="46" y="126" width="400" height="40" fill="#ffa8a8"/><text x="246" y="151" font-size="13" text-anchor="middle" fill="#c92a2a">uçurum: −100</text>
<text x="26" y="152" font-size="15" text-anchor="middle" fill="currentColor">S</text><text x="466" y="152" font-size="15" text-anchor="middle" fill="currentColor">G</text>
<polyline points="26,146 26,106 466,106 466,146" fill="none" stroke="#e03131" stroke-width="4" stroke-linejoin="round"/>
<polyline points="26,146 26,26 466,26 466,146" fill="none" stroke="#1c7ed6" stroke-width="4" stroke-linejoin="round" stroke-dasharray="8 4"/>
<text x="140" y="186" font-size="12" fill="#e03131">Q-learning: 13 adım, ödül −13</text><text x="320" y="186" font-size="12" fill="#1c7ed6">SARSA: 17 adım, ödül −17</text>
</svg>

Python bölümündeki 30 tekrarlı deneyde ($\varepsilon = 0{,}1$, $\alpha = 0{,}2$, 500 bölüm) Q-learning'in açgözlü yolu her seferinde uçurumun hemen kenarından gider ve en kısa yolu (ödül $-13$) bulur. SARSA'nın yolu ise denemelerin %73'ünde üst sıradan geçer (medyan ödül $-17$). Ama eğitim sırasında, keşif devam ederken, tablo tersine döner: Q-learning'in son 100 bölümdeki ortalama ödülü $-48{,}6$, SARSA'nınki $-23{,}4$'tür. Q-learning uçurumun kenarında yürürken ε olasılıkla attığı rastgele adımlar onu sık sık aşağı düşürür. Hangisinin "daha iyi" olduğu sorunun ne olduğuna bağlıdır: eğitim sonunda keşif kapatılacaksa Q-learning, öğrenirken yapılan hatalar da gerçek bir maliyetse (robotun düşmesi, müşteriye kötü teklif) SARSA tercih edilir.

**Kısaca:** Q-learning ve SARSA, Bellman denklemini tek tek deneyimlerle tahmin eden TD yöntemleridir. Q-learning keşifsiz en iyi politikanın değerini öğrenir (off-policy), SARSA izlenen politikanın değerini öğrenir (on-policy) ve bu yüzden keşfin risklerinden kaçınır.

## Büyük problemler: function approximation, DQN ve policy gradient

Yukarıdaki yöntemler her durum-eylem çifti için bir tablo hücresi tutar. Satrançta ya da bir video oyununun ekran görüntüsünde durum sayısı astronomiktir ve tablo imkânsızdır. Çözüm, $Q(s, a)$'yı parametreli bir fonksiyonla, örneğin bir sinir ağıyla, $Q(s, a; \theta)$ olarak yaklaşık temsil etmektir (**function approximation**). Bu sayede benzer durumlar arasında genelleme yapılır.

**DQN** (deep Q-network; Mnih ve ark., 2015), Atari oyunlarını ekran piksellerinden öğrenerek bu yaklaşımı ünlü yaptı. Q-learning'i bir sinir ağıyla doğrudan birleştirmek kararsızdır, çünkü ardışık deneyimler birbirine çok benzer ve hedef de öğrenilen ağın kendisine bağlıdır. DQN iki düzeltme getirdi: **experience replay** (geçişler bir bellekte saklanır ve rastgele karıştırılarak öğrenilir) ve **target network** (TD hedefi, yavaş güncellenen ayrı bir ağ kopyasıyla hesaplanır). Sutton ve Barto, function approximation, bootstrapping ve off-policy öğrenme bir araya geldiğinde yakınsama garantisinin kaybolduğunu gösterir ve buna **deadly triad** der.

Bir başka yol, değer fonksiyonu yerine politikayı doğrudan parametrelendirmektir. **Policy gradient** yöntemleri $\pi_\theta(a \mid s)$ politikasının beklenen return'ü $J(\theta)$'yı gradient ascent ile artırır. **Policy gradient teoremi** bu gradyanı ortamın modeli olmadan hesaplanabilir bir biçimde verir:

$$\nabla_\theta J(\theta) = \mathbb E_{\pi_\theta}\big[\nabla_\theta \log \pi_\theta(a_t \mid s_t)\; \big(G_t - b(s_t)\big)\big]$$

**Terimler:**
- $J(\theta)$: politikanın beklenen return'ü; en büyüklenmek istenen amaç.
- $\nabla_\theta \log \pi_\theta(a_t \mid s_t)$: seçilen eylemin olasılığını artıran yön.
- $G_t$: o eylemden sonra gerçekten toplanan return.
- $b(s_t)$: **baseline**, genellikle durumun tahmini değeri $V(s_t)$; gradyanın beklenen değerini değiştirmez ama varyansını azaltır.
- $G_t - b(s_t)$: **advantage**; eylem beklenenden iyiyse pozitif, kötüyse negatif.

Okunuşu sezgiseldir: beklenenden iyi sonuç veren eylemlerin olasılığını artır, kötü sonuç verenlerinkini azalt. Bu en basit hâliyle **REINFORCE** algoritmasıdır. Baseline'ı ayrı bir ağla öğrenen yöntemlere **actor-critic** denir: actor politikayı, critic değer fonksiyonunu öğrenir. **PPO** (proximal policy optimization), politikanın bir güncellemede fazla değişmesini engelleyen bir kırpma ile bu ailenin bugün en yaygın kullanılan üyesidir; büyük dil modellerinin insan geri bildirimiyle eğitilmesinde (RLHF) de kullanılır ([LLM'leri uyarlama](#llm-uyarlama) sayfası). Policy gradient yöntemleri sürekli eylem uzaylarında (robot eklem açıları) ve rastlantısal politikalarda doğal olarak çalışır; karşılığında varyansları yüksektir ve çok örnek isterler.

| aile | ne öğrenir? | güçlü yanı | zayıf yanı | örnek |
|---|---|---|---|---|
| Value-based | $Q(s, a)$; politika $\arg\max$ ile okunur | Örnek verimli, off-policy veriden öğrenebilir | Sürekli eylemlerde zor, function approximation ile kararsız olabilir | Q-learning, DQN |
| Policy-based | $\pi_\theta(a \mid s)$ doğrudan | Sürekli eylemler, rastlantısal politikalar | Yüksek varyans, çok örnek ister | REINFORCE |
| Actor-critic | Hem politika hem değer | Policy gradient'in varyansını düşürür | İki ağın birlikte ayarlanması gerekir | A2C, PPO, SAC |
| Model-based | Ortamın modeli $P$, $R$; onunla planlar | Çok daha az etkileşimle öğrenir | Model hatası birikir | Dyna, AlphaZero (bilinen kurallarla) |

**Kısaca:** Büyük durum uzaylarında $Q$ ya da politika bir sinir ağıyla temsil edilir. DQN replay ve target network ile Q-learning'i kararlı hale getirir; policy gradient yöntemleri politikayı doğrudan, beklenenden iyi eylemleri güçlendirerek öğrenir.

## RL ne zaman kullanılır, ne zaman kullanılmaz?

RL'nin parladığı alanlar ortak bir yapıya sahiptir: kararlar ardışıktır, bugünkü karar gelecekteki durumu değiştirir ve deneme yapmak ucuzdur ya da iyi bir simülatör vardır. Oyunlar (Go'da AlphaGo, Atari), simülatörde eğitilen robot kontrolü, veri merkezi soğutma ve enerji yönetimi, reklam teklif verme, envanter ve dinamik fiyatlandırma, dil modellerinin insan tercihleriyle hizalanması bunun örnekleridir. Öneri sistemlerinde ve CRM'de bir müşteriye bugün ne gösterildiğinin yarınki ilgisini değiştirdiği, yani uzun vadeli müşteri değerinin önemli olduğu durumlar da RL ile modellenebilir.

Buna karşılık kararlar birbirini etkilemiyorsa, yani her karar tek başına değerlendirilebiliyorsa, RL gereksiz bir karmaşıklıktır: geçmiş veriden tahmin yapılacaksa supervised learning, en iyi seçeneği deneyerek bulmak gerekiyorsa [multi-armed bandits](#bandit) yeterlidir. Bandit problemi aslında tek durumlu bir MDP'dir. Gerçek dünyada deneme yanılma pahalı ya da tehlikeliyse (tedavi, kredi kararları) ajanın canlı ortamda keşif yapması kabul edilemez; bu durumda yalnızca geçmiş veriden öğrenen **offline RL** gerekir ve bu, geçmiş politikanın hiç denemediği eylemlerin değerini tahmin etme sorunu nedeniyle zordur.

**Kısaca:** RL, ardışık ve birbirini etkileyen kararların olduğu, denemenin ucuz ya da simüle edilebildiği problemlerde güçlüdür; bağımsız kararlar için supervised learning ya da bandit yöntemleri daha basit ve güvenilirdir.

## Sınırlamalar ve nasıl çözülür?

- **Örnek verimsizliği.** Model-free yöntemler milyonlarca etkileşim isteyebilir. *Nasıl çözülür:* Simülatörde eğitmek, model-based yöntemler, experience replay, insan gösterimlerinden başlamak (imitation learning).
- **Ödül tasarımı.** Ajan, tasarlanan ödülü beklenmedik yollarla en büyükleyebilir (**reward hacking**); örneğin bir yarış oyununda tur atmak yerine puan veren bir nesnenin etrafında dönmek. *Nasıl çözülür:* Ödülü asıl hedefe yakın tanımlamak, ara ödülleri (reward shaping) potansiyel tabanlı biçimde eklemek, davranışı gözle incelemek.
- **Keşif.** Seyrek ödüllü ortamlarda rastgele keşif ödüle hiç ulaşmayabilir. *Nasıl çözülür:* İyimser başlangıç değerleri, keşif bonusları (merak, sayım tabanlı), hedef koşullu öğrenme.
- **Kararsızlık.** Function approximation, bootstrapping ve off-policy öğrenme birlikte ıraksayabilir. *Nasıl çözülür:* Target network, experience replay, PPO gibi güncelleme büyüklüğünü sınırlayan yöntemler.
- **Gerçek dünyada güvenlik.** Keşif sırasında yapılan hatalar gerçek bir maliyettir. *Nasıl çözülür:* On-policy ve temkinli yöntemler (SARSA örneğindeki gibi), kısıtlı MDP'ler, önce simülatörde ve offline veride değerlendirmek.
- **Markov varsayımı.** Ajan durumun tamamını göremiyorsa (partially observable) geçmiş de önemlidir. *Nasıl çözülür:* Son birkaç gözlemi duruma eklemek, RNN gibi hafızalı politikalar, POMDP çerçevesi.

## Kaynaklar nerede ayrışıyor?

| Konu | Sutton ve Barto (Reinforcement Learning: An Introduction) | Bertsekas (dinamik programlama ve optimal kontrol) | Mnih ve ark. (DQN), Schulman ve ark. (PPO) | Russell ve Norvig (AIMA) |
|---|---|---|---|---|
| Bakış açısı | Öğrenme; TD öğrenmesi merkezde | Kontrol teorisi ve optimizasyon | Ölçeklenebilir deep RL mühendisliği | Yapay zekâda ajan kavramı |
| Ödül ve maliyet | Ödül en büyüklenir | Maliyet en küçüklenir; işaret farkı dışında aynı | Ödül, çoğu zaman kırpılmış | Fayda (utility) |
| Yakınsama | Tablo yöntemlerinde garanti; deadly triad uyarısı | Contraction ve sabit nokta teorisi ayrıntılı | Deneysel; teoriden çok kararlılık hileleri | Kısaca |
| Öne çıkan yöntemler | Monte Carlo, TD, SARSA, Q-learning, policy gradient | Value ve policy iteration, rollout, yaklaşık DP | DQN, replay, target network, PPO | Value iteration, Q-learning, politika arama |

## Simülasyon: cliff walking

<!-- sim -->

Denemeye değer birkaç şey:

- Varsayılan ayarlarda (Q-learning, $\varepsilon = 0{,}1$, $\alpha = 0{,}2$, 500 bölüm) açgözlü yol uçurumun kenarından gider ve en kısa yolu bulur (ödül $-13$), ama eğitimdeki son 100 bölümün ortalama ödülü $-47{,}8$'dir.
- Algoritmayı SARSA yap: yol üst sıradan geçer (ödül $-17$) ve eğitimdeki ortalama ödül $-28{,}2$'ye yükselir. Yeni deneme değerini değiştirerek farklı tekrarlara bak; SARSA bazen ikinci sıradan da geçer (ödül $-15$).
- $\varepsilon$'u 0,25'e çıkar: Q-learning'in eğitimdeki ortalama ödülü $-129$'a düşer, SARSA $-36{,}6$'da kalır ve yolu yine üst sıradadır. Keşif ne kadar çoksa, keşfi hesaba katmanın değeri o kadar büyüktür.
- $\varepsilon$'u 0,01'e indir: iki algoritmanın eğitimdeki ödülü birbirine yaklaşır ($-19{,}5$ ve $-17{,}3$).
- SARSA'da $\alpha$'yı 0,5'e çıkar: Q değerleri gürültülü kalır ve bu denemede açgözlü yol bir döngüye girip hedefe ulaşmaz.
- Bölüm sayısını 30'a indir: ajan henüz hedefe giden bir yol öğrenmemiştir.

## Python ile

Dört deney yaptık: koridor örneğinde value iteration tablosunun doğrulanması; aynı geçiş için Q-learning ve SARSA güncellemelerinin karşılaştırılması; $\gamma$'ya göre yakın ve küçük ile uzak ve büyük ödül arasındaki seçim; cliff walking'de Q-learning ve SARSA'nın 30 tekrarlı karşılaştırması.

```python
import numpy as np, pandas as pd
pd.set_option("display.width", 120)

# 1) Elle çözülen örnek: 3 odalı koridor, sağdaki çıkış +10, her adım −1, γ = 0,9; value iteration
g = 0.9; V = np.zeros(4); satir = []
for k in range(1, 6):
    Y = V.copy()
    for s in range(3):
        sag = (10 if s == 2 else -1 + g * V[s + 1])       # 3. odadan sağa çıkış hedeftir
        sol = -1 + g * V[max(s - 1, 0)]                  # 1. odada sola gitmek yerinde saymaktır
        Y[s] = max(sag, sol)
    V = Y; satir.append([k] + list(np.round(V[:3], 2)))
print(pd.DataFrame(satir, columns=["iterasyon", "V(oda 1)", "V(oda 2)", "V(oda 3)"]).to_string(index=False))

# 2) Bir TD güncellemesi: aynı geçiş için Q-learning ve SARSA hedefi
Q_sa, r, alfa, maxQ, Q_secilen = 2.0, -1.0, 0.5, 5.0, -20.0
for ad, sonraki in [("Q-learning", maxQ), ("SARSA", Q_secilen)]:
    hedef = r + g * sonraki; d = hedef - Q_sa
    print(f"{ad:10s} hedef = {hedef:6.2f}  TD hatası = {d:6.2f}  yeni Q = {Q_sa + alfa * d:6.2f}")

# 3) γ'nın anlamı: başlangıçtan 2 adım solda +1, 6 adım sağda +10 olan bir koridor
def tercih(g, n=9, bas=2):
    V = np.zeros(n)
    for _ in range(200):
        Y = V.copy()
        for s in range(1, n - 1):
            q = []
            for s2 in (s - 1, s + 1):
                q.append(1 if s2 == 0 else 10 if s2 == n - 1 else g * V[s2])
            Y[s] = max(q)
        V = Y
    sol = 1 if bas - 1 == 0 else g * V[bas - 1]; sag = g * V[bas + 1]
    return round(sol, 3), round(sag, 3), "sola (+1)" if sol > sag else "sağa (+10)"
print(pd.DataFrame([[gg, *tercih(gg)] for gg in (0.3, 0.5, 0.55, 0.6, 0.9, 0.99)],
                   columns=["γ", "sola gitmenin değeri", "sağa gitmenin değeri", "seçim"]).to_string(index=False))
print("kuramsal kesişim: γ^4 = 0,1 → γ =", round(0.1 ** 0.25, 3))

# 4) Cliff walking (4 × 12): Q-learning ve SARSA, ε = 0,1, α = 0,2, 500 bölüm, 30 tekrar
H, W, bas, hedef_h = 4, 12, (3, 0), (3, 11); A = [(-1, 0), (1, 0), (0, -1), (0, 1)]
def adim(s, a):
    r_, c_ = min(max(s[0] + A[a][0], 0), H - 1), min(max(s[1] + A[a][1], 0), W - 1)
    if r_ == 3 and 1 <= c_ <= 10: return bas, -100, False
    return (r_, c_), -1, (r_, c_) == hedef_h
def egit(alg, seed, eps=0.1, alfa=0.2, n=500):
    rng = np.random.default_rng(seed); Q = np.zeros((H, W, 4)); getiri = []
    def sec(s):
        if rng.random() < eps: return int(rng.integers(4))
        return int(rng.choice(np.flatnonzero(Q[s] == Q[s].max())))
    for _ in range(n):
        s = bas; a = sec(s); G = 0
        for _ in range(1000):
            s2, r, bitti = adim(s, a); G += r; a2 = sec(s2)
            t = r if bitti else r + (Q[s2].max() if alg == "Q-learning" else Q[s2][a2])
            Q[s][a] += alfa * (t - Q[s][a]); s, a = s2, a2
            if bitti: break
        getiri.append(G)
    s, G, yol = bas, 0, [bas]
    for _ in range(60):                                   # eğitimden sonra açgözlü (ε = 0) yol
        s, r, bitti = adim(s, int(np.argmax(Q[s]))); G += r; yol.append(s)
        if bitti: break
    return np.mean(getiri[-100:]), (G if bitti else np.nan), min(p[0] for p in yol)
tablo = []
for alg in ("Q-learning", "SARSA"):
    sonuc = np.array([egit(alg, sd) for sd in range(30)])
    tablo.append([alg, round(sonuc[:, 0].mean(), 1), np.nanmedian(sonuc[:, 1]), round(np.mean(~np.isnan(sonuc[:, 1])), 2),
                  round(np.mean(sonuc[:, 2] == 2), 2), round(np.mean(sonuc[:, 2] == 0), 2)])
print(pd.DataFrame(tablo, columns=["algoritma", "eğitimde ödül (son 100)", "açgözlü yol ödülü (medyan)", "hedefe ulaşan pay",
                                   "uçurum kenarından giden pay", "üst sıradan giden pay"]).to_string(index=False))
```

```text
 iterasyon  V(oda 1)  V(oda 2)  V(oda 3)
         1      -1.0      -1.0      10.0
         2      -1.9       8.0      10.0
         3       6.2       8.0      10.0
         4       6.2       8.0      10.0
         5       6.2       8.0      10.0
Q-learning hedef =   3.50  TD hatası =   1.50  yeni Q =   2.75
SARSA      hedef = -19.00  TD hatası = -21.00  yeni Q =  -8.50
   γ  sola gitmenin değeri  sağa gitmenin değeri      seçim
0.30                 0.300                 0.027  sola (+1)
0.50                 0.500                 0.312  sola (+1)
0.55                 0.550                 0.503  sola (+1)
0.60                 0.600                 0.778 sağa (+10)
0.90                 4.783                 5.905 sağa (+10)
0.99                 9.321                 9.510 sağa (+10)
kuramsal kesişim: γ^4 = 0,1 → γ = 0.562
 algoritma  eğitimde ödül (son 100)  açgözlü yol ödülü (medyan)  hedefe ulaşan pay  uçurum kenarından giden pay  üst sıradan giden pay
Q-learning                    -48.6                       -13.0               1.00                          1.0                   0.00
     SARSA                    -23.4                       -17.0               0.97                          0.0                   0.73
```

Sonuçlardan çıkanlar:

- **Elle yapılan hesaplar doğrulanıyor.** Koridor değerleri 3. iterasyonda 6,2, 8 ve 10'a ulaşıp sabitleniyor. TD örneğinde Q-learning $Q$'yu 2,75'e çıkarıyor, SARSA $-8{,}5$'e indiriyor.
- **$\gamma$ sabrı belirliyor.** $\gamma \le 0{,}55$ iken ajan yakındaki $+1$'e, $\gamma \ge 0{,}6$ iken uzaktaki $+10$'a gidiyor; kuramsal kesişim 0,562.
- **Q-learning en kısa yolu, SARSA güvenli yolu öğreniyor.** Q-learning'in açgözlü yolu 30 denemenin hepsinde uçurumun kenarından gidiyor (ödül $-13$); SARSA'nın yolu %73'ünde üst sıradan (medyan ödül $-17$) geçiyor ve hiçbir denemede uçurumun kenarını kullanmıyor.
- **Öğrenirken tablo tersine dönüyor.** Eğitimin son 100 bölümünde ortalama ödül Q-learning'de $-48{,}6$, SARSA'da $-23{,}4$. SARSA'nın açgözlü yolu denemelerin %3'ünde döngüye girip hedefe ulaşmıyor; sabit $\alpha$ ile Q değerleri tam yakınsamıyor.

## Sık görülen sorunlar ve nasıl çözülür?

**Ajan hiç öğrenmiyor, ödül hep aynı.** Ödül çok seyrek ve rastgele keşif ona ulaşmıyordur. *Nasıl çözülür:* Ara ödüller eklemek, iyimser başlangıç değerleri, keşif bonusu ya da daha kısa bölümlerle başlamak.

**Ajan ödülü beklenmedik bir yolla en büyüklüyor.** Ödül fonksiyonu asıl hedefi tam yansıtmıyordur (reward hacking). *Nasıl çözülür:* Ajanın davranışını izlemek, ödülü asıl hedefe bağlamak ve istenmeyen davranışlara ceza eklemek.

**Eğitim eğrisi dalgalı, performans aniden çöküyor.** Öğrenme hızı yüksek ya da güncellemeler çok büyüktür; deep RL'de deadly triad etkisidir. *Nasıl çözülür:* $\alpha$'yı azaltmak, target network ve replay kullanmak, PPO gibi kırpılmış güncellemelere geçmek, birden fazla tohumla (seed) sonuçları ortalamak.

**Simülatörde iyi olan politika gerçek ortamda başarısız.** Simülatör gerçeği tam yansıtmıyordur (sim-to-real gap). *Nasıl çözülür:* Simülatör parametrelerini rastgele değiştirerek eğitmek (domain randomization), gerçek veriyle ince ayar.

**Öğrenme bitti ama ajan hâlâ rastgele davranıyor.** Değerlendirmede de ε-greedy kullanılıyordur. *Nasıl çözülür:* Değerlendirmede açgözlü politikayı kullanmak ve eğitim boyunca $\varepsilon$'u azaltmak.

## Kendini sına

<details><summary>1. RL'yi supervised learning'den ayıran üç özellik nedir?</summary>

Doğru eylem söylenmez, yalnızca ödül verilir; ödül gecikmeli gelebilir, yani bir kararın değeri ancak sonraki adımlarda ortaya çıkar; ve ajanın kararları gelecekte göreceği veriyi değiştirir, bu yüzden keşif ile sömürü arasında denge kurmak gerekir.
</details>

<details><summary>2. Bellman denklemi neyi söyler ve value iteration neden yakınsar?</summary>

Bir durumun en iyi değerinin, en iyi eylemin anlık ödülü artı ulaşılan durumun indirimli en iyi değeri olduğunu söyler. Value iteration bu denklemi bir güncelleme olarak tekrar uygular; $\gamma < 1$ iken güncelleme bir contraction'dır, iki tahmin arasındaki en büyük farkı her adımda en az $\gamma$ katına indirir ve tek bir sabit noktaya, $V^*$'a yakınsar.
</details>

<details><summary>3. Q-learning ile SARSA arasındaki tek fark nedir ve cliff walking'de neden farklı yollar öğrenirler?</summary>

TD hedefinde Q-learning sonraki durumdaki en büyük $Q$ değerini, SARSA ise gerçekten seçilen eylemin $Q$ değerini kullanır. Q-learning keşifsiz en iyi politikanın değerini öğrendiği için en kısa yolu, uçurumun kenarını seçer. SARSA ε-greedy keşfin uçuruma düşürebileceğini hesaba katar ve daha uzun ama güvenli bir yol seçer.
</details>

<details><summary>4. Ajan ya bir sonraki adımda 1 birim ödül alabilir ya da 5. adımda 10 birim. $\gamma = 0{,}5$ ise hangisini seçer, $\gamma = 0{,}6$ ise?</summary>

Bir sonraki adımdaki ödül indirimsiz gelir: değeri 1'dir. 5. adımdaki ödül 4 kez indirilir: $\gamma = 0{,}5$ için $0{,}5^4 \times 10 = 0{,}625$, bu yüzden ajan yakındaki 1 birimi seçer. $\gamma = 0{,}6$ için $0{,}6^4 \times 10 = 1{,}296$ olur ve ajan beklemeyi, yani 10 birimi seçer.
</details>

<details><summary>5. Bir problemde her müşteriye bir teklif gösteriliyor ve teklifin sonraki davranışı etkilemediği varsayılıyor. RL gerekli midir?</summary>

Hayır. Kararlar birbirini etkilemiyorsa durum geçişi yoktur ve problem tek durumlu bir MDP'ye, yani bir bandit problemine indirgenir. Geçmiş veriden tahmin için supervised learning, deneyerek en iyi teklifi bulmak için multi-armed bandit yöntemleri yeterlidir. Teklif müşterinin gelecekteki ilgisini değiştiriyorsa RL anlamlı hale gelir.
</details>
