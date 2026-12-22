# Data Science Notes

**Site: https://ferhatmetin34.github.io/data-science-notes/**

Interactive, bilingual (Turkish / English) study site covering data science and machine learning topic by topic, with simulations.

Sitenin üstündeki arama kutusu büyük/küçük harf, Türkçe karakter ve küçük yazım hatalarına toleranslıdır (`/` tuşu kutuya odaklar). Arama indeksi `python3 tools/build_search.py` ile `search-index.json` olarak üretilir. / The search box at the top ignores case, Turkish characters and small typos (`/` focuses it); its index is built into `search-index.json` by `tools/build_search.py`.

## İçindekiler / Contents

37 bölüm, 268 konu; hepsinin sayfası yazıldı. / 37 parts, 268 topics; every topic has its page.

### 1. Başlarken / Getting started

1. ✅ [Data science nedir, project lifecycle](https://ferhatmetin34.github.io/data-science-notes/#veri-bilimi) / What is data science, project lifecycle
2. ✅ [Roller ve kariyer: data analyst, data scientist, ML engineer, data engineer](https://ferhatmetin34.github.io/data-science-notes/#roller) / Roles and careers: data analyst, data scientist, ML engineer, data engineer
3. ✅ [Problem framing: iş sorusundan data sorusuna](https://ferhatmetin34.github.io/data-science-notes/#problem-cercevesi) / Problem framing: from a business question to a data question
4. ✅ [ML'in büyük haritası: supervised, unsupervised, reinforcement, generative](https://ferhatmetin34.github.io/data-science-notes/#ml-haritasi) / The big map of ML: supervised, unsupervised, reinforcement, generative
5. ✅ [İstatistiğin türleri: descriptive vs inferential, frequentist vs Bayesian](https://ferhatmetin34.github.io/data-science-notes/#istatistik-turleri) / Kinds of statistics: descriptive vs inferential, frequentist vs Bayesian
6. ✅ [Data types ve measurement scales](https://ferhatmetin34.github.io/data-science-notes/#veri-tipleri) / Data types and measurement scales
7. ✅ [Data nereden gelir: kaynaklar, sampling ve bias](https://ferhatmetin34.github.io/data-science-notes/#veri-toplama) / Where data comes from: sources, sampling and bias
8. ✅ [Araç kutusu: Python, Jupyter, NumPy, pandas, scikit-learn](https://ferhatmetin34.github.io/data-science-notes/#python-ortami) / The toolbox: Python, Jupyter, NumPy, pandas, scikit-learn
9. ✅ [Data ethics, privacy ve sorumlu kullanım](https://ferhatmetin34.github.io/data-science-notes/#etik) / Data ethics, privacy and responsible use

### 2. Linear algebra

1. ✅ [Vectors, matrices, linear transformations](https://ferhatmetin34.github.io/data-science-notes/#lineer-cebir)
2. ✅ [Linear equation systems: Gaussian elimination ve LU](https://ferhatmetin34.github.io/data-science-notes/#denklem-sistemleri) / Systems of linear equations: Gaussian elimination and LU
3. ✅ [Vector spaces: span, basis, dimension ve rank](https://ferhatmetin34.github.io/data-science-notes/#vektor-uzaylari) / Vector spaces: span, basis, dimension and rank
4. ✅ [Determinant](https://ferhatmetin34.github.io/data-science-notes/#determinant) / Determinants
5. ✅ [Orthogonality, projection ve least squares](https://ferhatmetin34.github.io/data-science-notes/#ortogonallik) / Orthogonality, projections and least squares
6. ✅ [Eigenvalues, eigenvectors ve SVD](https://ferhatmetin34.github.io/data-science-notes/#matris-ayristirma) / Eigenvalues, eigenvectors and SVD
7. ✅ [Positive definite matrices ve quadratic forms](https://ferhatmetin34.github.io/data-science-notes/#positive-definite) / Positive definite matrices and quadratic forms
8. ✅ [Norms, condition number, pseudo-inverse ve numerical linear algebra](https://ferhatmetin34.github.io/data-science-notes/#norm-kosul) / Norms, condition number, pseudo-inverse and numerical linear algebra
9. ✅ [Matrix calculus: ML formüllerinin türevleri](https://ferhatmetin34.github.io/data-science-notes/#matris-kalkulus) / Matrix calculus: derivatives of ML formulas

### 3. Calculus ve optimization / Calculus and optimization

1. ✅ [Derivative, gradient ve chain rule](https://ferhatmetin34.github.io/data-science-notes/#turev-gradyan) / Derivatives, gradients and the chain rule
2. ✅ [Gradient descent: univariate ve multivariate](https://ferhatmetin34.github.io/data-science-notes/#optimizasyon) / Gradient descent: univariate and multivariate
3. ✅ [SGD, mini-batch, momentum ve adaptive optimizers (Adam)](https://ferhatmetin34.github.io/data-science-notes/#sgd) / SGD, mini-batches, momentum and adaptive optimizers (Adam)
4. ✅ [Second-order methods: Newton ve quasi-Newton (BFGS)](https://ferhatmetin34.github.io/data-science-notes/#second-order) / Second-order methods: Newton and quasi-Newton (BFGS)
5. ✅ [Constrained optimization: Lagrange multipliers](https://ferhatmetin34.github.io/data-science-notes/#kisitli-opt)

### 4. Probability

1. ✅ [Olasılığın temelleri: sample space, events, axioms](https://ferhatmetin34.github.io/data-science-notes/#olasilik-temel) / Probability basics: sample space, events, axioms
2. ✅ [Conditional probability ve Bayes theorem](https://ferhatmetin34.github.io/data-science-notes/#olasilik-bayes) / Conditional probability and Bayes theorem
3. ✅ [Random variables: PMF, PDF, CDF](https://ferhatmetin34.github.io/data-science-notes/#rastgele-degisken)
4. ✅ [Multiple random variables: joint, marginal, conditional](https://ferhatmetin34.github.io/data-science-notes/#cok-degiskenli)
5. ✅ [Discrete distributions: Bernoulli, binomial, Poisson](https://ferhatmetin34.github.io/data-science-notes/#kesikli-dagilim)
6. ✅ [Continuous distributions: normal, exponential, t, χ², F](https://ferhatmetin34.github.io/data-science-notes/#surekli-dagilim)
7. ✅ [Bayesian ve frequentist yaklaşım](https://ferhatmetin34.github.io/data-science-notes/#bayes-frekansci) / Bayesian vs frequentist
8. ✅ [Variable types ve Markov chains](https://ferhatmetin34.github.io/data-science-notes/#markov) / Variable types and Markov chains
9. ✅ [Information theory: entropy, cross-entropy, KL divergence](https://ferhatmetin34.github.io/data-science-notes/#bilgi-teorisi)

### 5. Descriptive statistics ve EDA / Descriptive statistics and EDA

1. ✅ [Measures of central tendency ve dispersion](https://ferhatmetin34.github.io/data-science-notes/#merkez-yayilim) / Measures of central tendency and dispersion
2. ✅ [Percentile, quantile, z-score ve frequency tables](https://ferhatmetin34.github.io/data-science-notes/#konum-olculeri) / Percentiles, quantiles, z-scores and frequency tables
3. ✅ [Skewness, kurtosis ve boxplot](https://ferhatmetin34.github.io/data-science-notes/#carpiklik) / Skewness, kurtosis and boxplots
4. ✅ [Distribution'ı görmek: histogram, KDE, ECDF, QQ plot](https://ferhatmetin34.github.io/data-science-notes/#dagilim-gorsel) / Seeing a distribution: histogram, KDE, ECDF, QQ plot
5. ✅ [Categorical data'yı özetlemek: crosstab ve pivot](https://ferhatmetin34.github.io/data-science-notes/#kategorik-ozet) / Summarising categorical data: crosstabs and pivots
6. ✅ [Covariance ve correlation](https://ferhatmetin34.github.io/data-science-notes/#korelasyon) / Covariance and correlation
7. ✅ [Data visualization: doğru grafik, dürüst grafik](https://ferhatmetin34.github.io/data-science-notes/#gorsellestirme) / Data visualization: the right chart, the honest chart
8. ✅ [Exploratory data analysis (EDA)](https://ferhatmetin34.github.io/data-science-notes/#eda)
9. ✅ [Data'dan gelen tuzaklar: bias ve paradoxes](https://ferhatmetin34.github.io/data-science-notes/#veri-tuzaklari) / Data pitfalls: biases and paradoxes

### 6. Inferential statistics

1. ✅ [Sampling methods](https://ferhatmetin34.github.io/data-science-notes/#ornekleme)
2. ✅ [Law of large numbers ve Central Limit Theorem](https://ferhatmetin34.github.io/data-science-notes/#merkezi-limit) / Law of large numbers and the Central Limit Theorem
3. ✅ [Standard deviation ve standard error](https://ferhatmetin34.github.io/data-science-notes/#standart-hata) / Standard deviation and standard error
4. ✅ [Point estimation: MLE ve estimator properties](https://ferhatmetin34.github.io/data-science-notes/#tahmin) / Point estimation: MLE and estimator properties
5. ✅ [Confidence intervals ve t-distribution](https://ferhatmetin34.github.io/data-science-notes/#guven-araligi) / Confidence intervals and the t-distribution
6. ✅ [Bayesian inference: credible interval ve Bayesian A/B testing](https://ferhatmetin34.github.io/data-science-notes/#bayes-cikarim) / Bayesian inference: credible intervals and Bayesian A/B testing
7. ✅ [Bootstrap ve resampling](https://ferhatmetin34.github.io/data-science-notes/#bootstrap) / Bootstrap and resampling

### 7. Hypothesis testing ve experiment design / Hypothesis testing and experiment design

1. ✅ [Hypothesis testing mantığı ve p-value](https://ferhatmetin34.github.io/data-science-notes/#hipotez-mantigi) / The logic of hypothesis testing and the p-value
2. ✅ [Type I error, Type II error ve statistical power](https://ferhatmetin34.github.io/data-science-notes/#hata-guc) / Type I error, Type II error and statistical power
3. ✅ [Power analizi ve sample size](https://ferhatmetin34.github.io/data-science-notes/#power-analizi) / Power analysis and sample size
4. ✅ [Parametric testler: z-test, t-test, paired t-test, Welch](https://ferhatmetin34.github.io/data-science-notes/#test-secimi) / Parametric tests: z-test, t-test, paired t-test, Welch
5. ✅ [Varsayım kontrolleri: normality ve equal variance](https://ferhatmetin34.github.io/data-science-notes/#varsayim-testleri) / Checking assumptions: normality and equal variance
6. ✅ [Non-parametric testler: Mann-Whitney U, Wilcoxon, Kruskal-Wallis, Friedman](https://ferhatmetin34.github.io/data-science-notes/#nonparametrik) / Non-parametric tests: Mann-Whitney U, Wilcoxon, Kruskal-Wallis, Friedman
7. ✅ [Chi-square tests](https://ferhatmetin34.github.io/data-science-notes/#ki-kare)
8. ✅ [ANOVA ve multiple comparisons](https://ferhatmetin34.github.io/data-science-notes/#anova) / ANOVA and multiple comparisons
9. ✅ [Post-hoc testler: hangi gruplar farklı?](https://ferhatmetin34.github.io/data-science-notes/#post-hoc) / Post-hoc tests: which groups differ?
10. ✅ [Multiple testing: Bonferroni, FDR ve p-hacking](https://ferhatmetin34.github.io/data-science-notes/#coklu-test) / Multiple testing: Bonferroni, FDR and p-hacking
11. ✅ [A/B testing ve experiment design](https://ferhatmetin34.github.io/data-science-notes/#ab-testi) / A/B testing and experiment design
12. ✅ [Multi-armed bandits: epsilon-greedy, UCB, Thompson sampling](https://ferhatmetin34.github.io/data-science-notes/#bandit)
13. ✅ [Hangi test ne zaman? Özet tablo ve karar akışı](https://ferhatmetin34.github.io/data-science-notes/#test-rehberi) / Which test when? Summary table and decision flow

### 8. Causal inference

1. ✅ [Causal inference temelleri: potential outcomes ve DAG](https://ferhatmetin34.github.io/data-science-notes/#nedensellik) / Foundations: potential outcomes and DAGs
2. ✅ [Propensity score: matching ve weighting (IPW)](https://ferhatmetin34.github.io/data-science-notes/#propensity) / Propensity scores: matching and weighting (IPW)
3. ✅ [Difference-in-differences ve synthetic control](https://ferhatmetin34.github.io/data-science-notes/#did) / Difference-in-differences and synthetic control
4. ✅ [Instrumental variables ve regression discontinuity](https://ferhatmetin34.github.io/data-science-notes/#iv-rdd) / Instrumental variables and regression discontinuity
5. ✅ [Double/Debiased Machine Learning (DML)](https://ferhatmetin34.github.io/data-science-notes/#double-ml)
6. ✅ [Uplift modeling, meta-learners ve causal forests](https://ferhatmetin34.github.io/data-science-notes/#uplift) / Uplift modeling, meta-learners and causal forests

### 9. Data preprocessing ve feature engineering / Data preprocessing and feature engineering

1. ✅ [Missing data: mechanisms ve imputation](https://ferhatmetin34.github.io/data-science-notes/#eksik-veri) / Missing data: mechanisms and imputation
2. ✅ [Outlier handling](https://ferhatmetin34.github.io/data-science-notes/#aykiri-deger)
3. ✅ [Feature scaling ve transformations](https://ferhatmetin34.github.io/data-science-notes/#olcekleme) / Feature scaling and transformations
4. ✅ [Discretization (binning)](https://ferhatmetin34.github.io/data-science-notes/#discretization)
5. ✅ [Seyrek veriyle çalışmak (sparsity)](https://ferhatmetin34.github.io/data-science-notes/#seyrek-veri) / Working with sparse data (sparsity)
6. ✅ [Categorical encoding ve feature engineering](https://ferhatmetin34.github.io/data-science-notes/#kodlama) / Categorical encoding and feature engineering
7. ✅ [Feature selection](https://ferhatmetin34.github.io/data-science-notes/#ozellik-secimi)
8. ✅ [Imbalanced data ve subsampling](https://ferhatmetin34.github.io/data-science-notes/#dengesiz-veri) / Imbalanced data and subsampling
9. ✅ [Oversampling: ROS, SMOTE, Borderline-SMOTE, ADASYN, SMOTE-NC, SVM-SMOTE](https://ferhatmetin34.github.io/data-science-notes/#oversampling)
10. ✅ [Undersampling: Tomek links, ENN, NearMiss, cluster centroids, OSS, CNN ve hibrit yöntemler](https://ferhatmetin34.github.io/data-science-notes/#undersampling) / Undersampling: Tomek links, ENN, NearMiss, cluster centroids, OSS, CNN and hybrid methods
11. ✅ [Data leakage](https://ferhatmetin34.github.io/data-science-notes/#leakage)

### 10. ML temelleri / ML fundamentals

1. ✅ [Learning paradigms ve loss functions](https://ferhatmetin34.github.io/data-science-notes/#ogrenme-turleri) / Learning paradigms and loss functions
2. ✅ [Bias-variance tradeoff ve overfitting](https://ferhatmetin34.github.io/data-science-notes/#bias-varyans) / Bias-variance tradeoff and overfitting
3. ✅ [Statistical learning theory: PAC, VC boyutu ve genelleme sınırları](https://ferhatmetin34.github.io/data-science-notes/#ogrenme-teorisi) / Statistical learning theory: PAC, VC dimension and generalization bounds
4. ✅ [Train/dev/test split ve cross-validation](https://ferhatmetin34.github.io/data-science-notes/#capraz-dogrulama) / Train/dev/test split and cross-validation
5. ✅ [Error analysis ve iterative development](https://ferhatmetin34.github.io/data-science-notes/#hata-analizi) / Error analysis and iterative development

### 11. Regression

1. ✅ [Simple ve multiple linear regression](https://ferhatmetin34.github.io/data-science-notes/#dogrusal-regresyon) / Simple and multiple linear regression
2. ✅ [Regression assumptions ve OLS output](https://ferhatmetin34.github.io/data-science-notes/#regresyon-varsayimlari) / Regression assumptions and reading OLS output
3. ✅ [R², adjusted R², AIC ve BIC](https://ferhatmetin34.github.io/data-science-notes/#model-secimi) / R², adjusted R², AIC and BIC
4. ✅ [Multicollinearity ve VIF](https://ferhatmetin34.github.io/data-science-notes/#vif) / Multicollinearity and VIF
5. ✅ [Regularization: Ridge, Lasso, Elastic Net](https://ferhatmetin34.github.io/data-science-notes/#regularization)
6. ✅ [Regression metrics](https://ferhatmetin34.github.io/data-science-notes/#regresyon-metrik)
7. ✅ [Nonparametrik regresyon: smoothing splines, LOESS, kernel smoothing](https://ferhatmetin34.github.io/data-science-notes/#nonparametrik-regresyon) / Nonparametric regression: smoothing splines, LOESS, kernel smoothing
8. ✅ [GLM, splines ve GAM](https://ferhatmetin34.github.io/data-science-notes/#glm) / GLMs, splines and GAMs
9. ✅ [Exponential family, probit ve GLM teorisi](https://ferhatmetin34.github.io/data-science-notes/#exp-family-glm) / The exponential family, probit and GLM theory
10. ✅ [Mixed models ve hiyerarşik modeller](https://ferhatmetin34.github.io/data-science-notes/#mixed-models) / Mixed models and hierarchical models
11. ✅ [Quantile regression ve conformal prediction](https://ferhatmetin34.github.io/data-science-notes/#quantile-conformal) / Quantile regression and conformal prediction
12. ✅ [Survival analysis: Kaplan-Meier, Cox modeli ve censoring](https://ferhatmetin34.github.io/data-science-notes/#survival) / Survival analysis: Kaplan-Meier, the Cox model and censoring

### 12. Classification

1. ✅ [Logistic regression](https://ferhatmetin34.github.io/data-science-notes/#lojistik)
2. ✅ [Multiclass classification: softmax, one-vs-rest](https://ferhatmetin34.github.io/data-science-notes/#multiclass)
3. ✅ [Naive Bayes](https://ferhatmetin34.github.io/data-science-notes/#naive-bayes)
4. ✅ [LDA ve QDA: Gaussian discriminant analysis](https://ferhatmetin34.github.io/data-science-notes/#lda-qda) / LDA and QDA: Gaussian discriminant analysis
5. ✅ [k-NN ve distance metrics](https://ferhatmetin34.github.io/data-science-notes/#knn) / k-NN and distance metrics
6. ✅ [Support Vector Machines ve kernels](https://ferhatmetin34.github.io/data-science-notes/#svm) / Support Vector Machines and kernels
7. ✅ [Decision trees](https://ferhatmetin34.github.io/data-science-notes/#karar-agaci)
8. ✅ [Lift ve cumulative gain charts](https://ferhatmetin34.github.io/data-science-notes/#lift) / Lift and cumulative gain charts

### 13. Ensemble methods

1. ✅ [Bagging ve Random Forest](https://ferhatmetin34.github.io/data-science-notes/#bagging) / Bagging and Random Forest
2. ✅ [Boosting: AdaBoost ve Gradient Boosting](https://ferhatmetin34.github.io/data-science-notes/#boosting) / Boosting: AdaBoost and Gradient Boosting
3. ✅ [Histogram-based gradient boosting](https://ferhatmetin34.github.io/data-science-notes/#hist-boosting)
4. ✅ [XGBoost, LightGBM, CatBoost](https://ferhatmetin34.github.io/data-science-notes/#xgboost)
5. ✅ [Voting, stacking ve blending](https://ferhatmetin34.github.io/data-science-notes/#stacking) / Voting, stacking and blending

### 14. Model evaluation

1. ✅ [Confusion matrix metrics](https://ferhatmetin34.github.io/data-science-notes/#confusion)
2. ✅ [ROC ve precision-recall curves](https://ferhatmetin34.github.io/data-science-notes/#roc-pr) / ROC and precision-recall curves
3. ✅ [Ranking ve recommendation metrics: MRR, NDCG, MAP](https://ferhatmetin34.github.io/data-science-notes/#ranking-metrics) / Ranking and recommendation metrics: MRR, NDCG, MAP
4. ✅ [Calibration ve Brier score](https://ferhatmetin34.github.io/data-science-notes/#kalibrasyon) / Calibration and the Brier score
5. ✅ [Cost-sensitive learning](https://ferhatmetin34.github.io/data-science-notes/#cost-sensitive)
6. ✅ [Hiperparametre optimizasyonu ve Optuna](https://ferhatmetin34.github.io/data-science-notes/#hiperparametre) / Hyperparameter optimization and Optuna
7. ✅ [AutoML: H2O, FLAML, AutoGluon](https://ferhatmetin34.github.io/data-science-notes/#automl)
8. ✅ [İki modeli istatistiksel olarak kıyaslamak: McNemar test](https://ferhatmetin34.github.io/data-science-notes/#model-karsilastirma) / Comparing two models statistically: McNemar test

### 15. Unsupervised learning

1. ✅ [K-Means](https://ferhatmetin34.github.io/data-science-notes/#kmeans)
2. ✅ [Hierarchical clustering, DBSCAN ve spectral clustering](https://ferhatmetin34.github.io/data-science-notes/#hiyerarsik) / Hierarchical clustering, DBSCAN and spectral clustering
3. ✅ [Gaussian Mixture Models ve EM algorithm](https://ferhatmetin34.github.io/data-science-notes/#gmm) / Gaussian Mixture Models and the EM algorithm
4. ✅ [Number of clusters ve cluster validation](https://ferhatmetin34.github.io/data-science-notes/#kume-kalitesi) / Number of clusters and cluster validation
5. ✅ [PCA ve dimensionality reduction](https://ferhatmetin34.github.io/data-science-notes/#pca) / PCA and dimensionality reduction
6. ✅ [Manifold learning: kernel PCA, Isomap, LLE, Laplacian eigenmaps, t-SNE, UMAP](https://ferhatmetin34.github.io/data-science-notes/#manifold)
7. ✅ [Association rules ve market basket analysis: Apriori, FP-growth](https://ferhatmetin34.github.io/data-science-notes/#apriori) / Association rules and market basket analysis: Apriori, FP-growth
8. ✅ [Müşteri analitiği: RFM analizi ve müşteri segmentasyonu](https://ferhatmetin34.github.io/data-science-notes/#rfm) / Customer analytics: RFM analysis and customer segmentation
9. ✅ [Müşteri analitiği: Customer lifetime value (CLV)](https://ferhatmetin34.github.io/data-science-notes/#clv) / Customer analytics: customer lifetime value (CLV)
10. ✅ [Müşteri analitiği: Cohort analizi ve retention](https://ferhatmetin34.github.io/data-science-notes/#cohort) / Customer analytics: cohort analysis and retention
11. ✅ [Müşteri analitiği: Churn modelleme](https://ferhatmetin34.github.io/data-science-notes/#churn) / Customer analytics: churn modelling

### 16. Graph theory ve network analysis / Graph theory and network analysis

1. ✅ [Graph temelleri: node, edge, degree](https://ferhatmetin34.github.io/data-science-notes/#graph-temel) / Graph basics: nodes, edges, degree
2. ✅ [Walk, path, connectivity: BFS ve DFS](https://ferhatmetin34.github.io/data-science-notes/#graph-gezinme) / Walks, paths, connectivity: BFS and DFS
3. ✅ [Shortest path: Dijkstra, Bellman-Ford, Floyd-Warshall](https://ferhatmetin34.github.io/data-science-notes/#shortest-path) / Shortest paths: Dijkstra, Bellman-Ford, Floyd-Warshall
4. ✅ [Trees ve minimum spanning tree: Kruskal, Prim](https://ferhatmetin34.github.io/data-science-notes/#agac-mst) / Trees and minimum spanning trees: Kruskal, Prim
5. ✅ [Centrality: degree, closeness, betweenness, eigenvector, PageRank](https://ferhatmetin34.github.io/data-science-notes/#centrality)
6. ✅ [Network yapısı: clustering, density, small world, scale-free](https://ferhatmetin34.github.io/data-science-notes/#network-yapi) / Network structure: clustering, density, small world, scale-free
7. ✅ [Community detection](https://ferhatmetin34.github.io/data-science-notes/#community)
8. ✅ [Network analysis uygulamaları: fraud, öneri, sosyal ağ](https://ferhatmetin34.github.io/data-science-notes/#graph-fraud) / Network analysis in practice: fraud, recommendations, social networks
9. ✅ [Graph ML ve GNN](https://ferhatmetin34.github.io/data-science-notes/#graph-ml) / Graph ML and GNNs

### 17. Geospatial analiz / Geospatial analysis

1. ✅ [Koordinat sistemleri, projeksiyonlar ve geospatial veri formatları](https://ferhatmetin34.github.io/data-science-notes/#geo-temel) / Coordinate systems, projections and geospatial data formats
2. ✅ [Mesafeler (haversine) ve spatial join](https://ferhatmetin34.github.io/data-science-notes/#geo-mesafe) / Distances (haversine) and spatial joins
3. ✅ [Spatial autocorrelation: Moran's I ve LISA](https://ferhatmetin34.github.io/data-science-notes/#geo-otokorelasyon) / Spatial autocorrelation: Moran's I and LISA
4. ✅ [Mekânsal kümeleme ve hotspot analizi: DBSCAN, Getis-Ord Gi*](https://ferhatmetin34.github.io/data-science-notes/#geo-kume) / Spatial clustering and hotspot analysis: DBSCAN, Getis-Ord Gi*
5. ✅ [Spatial interpolation: IDW ve kriging](https://ferhatmetin34.github.io/data-science-notes/#geo-interpolasyon) / Spatial interpolation: IDW and kriging
6. ✅ [ML için mekânsal feature'lar ve spatial cross-validation](https://ferhatmetin34.github.io/data-science-notes/#geo-ml) / Spatial features for ML and spatial cross-validation

### 18. Anomaly detection

1. ✅ [Statistical methods ve extreme value analysis](https://ferhatmetin34.github.io/data-science-notes/#anomali-istatistik) / Statistical methods and extreme value analysis
2. ✅ [Linear methods: regression, PCA, one-class SVM](https://ferhatmetin34.github.io/data-science-notes/#anomali-dogrusal)
3. ✅ [Proximity-based methods: kNN, clustering, LOF](https://ferhatmetin34.github.io/data-science-notes/#anomali-yakinlik)
4. ✅ [High-dimensional anomaly detection: subspace methods ve Isolation Forest](https://ferhatmetin34.github.io/data-science-notes/#anomali-yuksek-boyut) / High-dimensional anomaly detection: subspace methods and Isolation Forest
5. ✅ [Supervised anomaly detection](https://ferhatmetin34.github.io/data-science-notes/#anomali-gozetimli)
6. ✅ [Time series anomaly detection](https://ferhatmetin34.github.io/data-science-notes/#anomali-zaman)
7. ✅ [Anomaly detection evaluation](https://ferhatmetin34.github.io/data-science-notes/#anomali-degerlendirme) / Evaluating anomaly detection

### 19. Interpretable ML

1. ✅ [Interpretability nedir](https://ferhatmetin34.github.io/data-science-notes/#yorumlanabilirlik) / What interpretability means
2. ✅ [Permutation importance, PDP, ICE, ALE](https://ferhatmetin34.github.io/data-science-notes/#feature-importance)
3. ✅ [SHAP ve LIME](https://ferhatmetin34.github.io/data-science-notes/#shap-lime) / SHAP and LIME
4. ✅ [Counterfactual explanations](https://ferhatmetin34.github.io/data-science-notes/#counterfactual)

### 20. Time series

1. ✅ [Time series components ve decomposition](https://ferhatmetin34.github.io/data-science-notes/#ts-bilesenler) / Time series components and decomposition
2. ✅ [Stationarity ve unit root tests](https://ferhatmetin34.github.io/data-science-notes/#duraganlik) / Stationarity and unit root tests
3. ✅ [Autocorrelation: ACF ve PACF](https://ferhatmetin34.github.io/data-science-notes/#acf-pacf) / Autocorrelation: ACF and PACF
4. ✅ [Moving average ve exponential smoothing](https://ferhatmetin34.github.io/data-science-notes/#smoothing) / Moving averages and exponential smoothing
5. ✅ [AR, MA, ARIMA, SARIMA, ARIMAX, SARIMAX](https://ferhatmetin34.github.io/data-science-notes/#arima)
6. ✅ [Prophet: trend, mevsimsellik ve tatil etkileri](https://ferhatmetin34.github.io/data-science-notes/#prophet) / Prophet: trend, seasonality and holiday effects
7. ✅ [VAR ve Granger nedenselliği](https://ferhatmetin34.github.io/data-science-notes/#var-granger) / VAR and Granger causality
8. ✅ [Kalman filtresi ve durum uzayı modelleri](https://ferhatmetin34.github.io/data-science-notes/#kalman) / Kalman filter and state space models
9. ✅ [Gizli Markov modelleri](https://ferhatmetin34.github.io/data-science-notes/#hmm) / Hidden Markov models
10. ✅ [Sinyal dönüşümleri: Fourier transform ve wavelet](https://ferhatmetin34.github.io/data-science-notes/#sinyal) / Signal transformations: Fourier and wavelets
11. ✅ [Makine öğrenmesi ve deep learning ile time series forecasting](https://ferhatmetin34.github.io/data-science-notes/#ts-ml) / Time series forecasting with ML and deep learning
12. ✅ [Zaman serisinde çapraz doğrulama ve geriye dönük test](https://ferhatmetin34.github.io/data-science-notes/#ts-backtest) / Time series cross-validation and backtesting

### 21. Deep learning

1. ✅ [Perceptron ve multilayer perceptron (MLP)](https://ferhatmetin34.github.io/data-science-notes/#mlp) / Perceptron and multilayer perceptron (MLP)
2. ✅ [Backpropagation: computational graph üzerinde elle](https://ferhatmetin34.github.io/data-science-notes/#backprop) / Backpropagation: by hand on a computational graph
3. ✅ [Activation ve loss fonksiyonları](https://ferhatmetin34.github.io/data-science-notes/#aktivasyon-loss) / Activation and loss functions
4. ✅ [Initialization ve normalization: BatchNorm, LayerNorm, vanishing/exploding gradient](https://ferhatmetin34.github.io/data-science-notes/#normalizasyon) / Initialization and normalization: BatchNorm, LayerNorm, vanishing/exploding gradients
5. ✅ [Deep learning'de regularization: dropout, weight decay, early stopping, data augmentation](https://ferhatmetin34.github.io/data-science-notes/#egitim) / Regularization in deep learning: dropout, weight decay, early stopping, data augmentation
6. ✅ [Convolutional Neural Networks (CNN)](https://ferhatmetin34.github.io/data-science-notes/#cnn)
7. ✅ [Grad-CAM: CNN görüntünün neresine bakıyor?](https://ferhatmetin34.github.io/data-science-notes/#grad-cam) / Grad-CAM: where in the image is a CNN looking?
8. ✅ [RNN ve LSTM](https://ferhatmetin34.github.io/data-science-notes/#rnn) / RNN and LSTM
9. ✅ [Attention ve Transformer: encoder, decoder, BERT, GPT, T5](https://ferhatmetin34.github.io/data-science-notes/#transformer) / Attention and the Transformer: encoder, decoder, BERT, GPT, T5
10. ✅ [Autoencoder ve embedding'ler](https://ferhatmetin34.github.io/data-science-notes/#autoencoder) / Autoencoders and embeddings

### 22. NLP ve LLM / NLP and LLMs

1. ✅ [Text preprocessing, TF-IDF ve embeddings](https://ferhatmetin34.github.io/data-science-notes/#metin) / Text preprocessing, TF-IDF and embeddings
2. ✅ [Topic modeling: LDA ve embedding tabanlı yöntemler](https://ferhatmetin34.github.io/data-science-notes/#topic-modeling) / Topic modeling: LDA and embedding-based methods
3. ✅ [Bir LLM nasıl çalışır](https://ferhatmetin34.github.io/data-science-notes/#llm) / How an LLM works
4. ✅ [Prompt engineering ve LLM API parametreleri](https://ferhatmetin34.github.io/data-science-notes/#prompt) / Prompt engineering and LLM API parameters
5. ✅ [RAG: semantic search ile LLM'e bilgi vermek](https://ferhatmetin34.github.io/data-science-notes/#rag) / RAG: giving an LLM knowledge with semantic search
6. ✅ [Fine-tuning: ne zaman, nasıl (LoRA)](https://ferhatmetin34.github.io/data-science-notes/#llm-uyarlama) / Fine-tuning: when and how (LoRA)
7. ✅ [Function calling, agents, MCP ve security](https://ferhatmetin34.github.io/data-science-notes/#ajanlar) / Function calling, agents, MCP and security
8. ✅ [LLMOps: evaluation, monitoring ve maliyet](https://ferhatmetin34.github.io/data-science-notes/#llmops) / LLMOps: evaluation, monitoring and cost

### 23. Kredi riski modellemesi / Credit risk modelling

1. ✅ [Kredi riskinin temelleri: PD, LGD, EAD ve beklenen kayıp](https://ferhatmetin34.github.io/data-science-notes/#kredi-risk-temel) / Credit risk basics: PD, LGD, EAD and expected loss
2. ✅ [PD modelleme ve scorecard](https://ferhatmetin34.github.io/data-science-notes/#pd-scorecard) / PD modelling and scorecards
3. ✅ [LGD ve EAD modelleme](https://ferhatmetin34.github.io/data-science-notes/#lgd-ead) / LGD and EAD modelling
4. ✅ [IFRS 9 ve kredi risk modeli doğrulama](https://ferhatmetin34.github.io/data-science-notes/#ifrs9-dogrulama) / IFRS 9 and credit risk model validation

### 24. Advanced ML

1. ✅ [Confident learning ve label noise](https://ferhatmetin34.github.io/data-science-notes/#confident-learning) / Confident learning and label noise
2. ✅ [Semi-supervised ve active learning](https://ferhatmetin34.github.io/data-science-notes/#semi-supervised) / Semi-supervised and active learning
3. ✅ [Transfer learning ve self-supervised learning](https://ferhatmetin34.github.io/data-science-notes/#transfer) / Transfer learning and self-supervised learning
4. ✅ [Öneri sistemleri (recommender systems)](https://ferhatmetin34.github.io/data-science-notes/#recsys) / Recommender systems
5. ✅ [Learning to rank: pointwise, pairwise, listwise, LambdaMART](https://ferhatmetin34.github.io/data-science-notes/#learning-to-rank)
6. ✅ [Reinforcement learning (pekiştirmeli öğrenme)](https://ferhatmetin34.github.io/data-science-notes/#rl) / Reinforcement learning
7. ✅ [Bayesian ML: MCMC, variational inference, Gaussian processes](https://ferhatmetin34.github.io/data-science-notes/#bayesian-ml)
8. ✅ [Generative models: VAE, GAN, diffusion](https://ferhatmetin34.github.io/data-science-notes/#generative)
9. ✅ [Bayesian networks ve CRF: genel bakış](https://ferhatmetin34.github.io/data-science-notes/#bayesian-networks) / Bayesian networks and CRFs: an overview

### 25. Privacy ve trustworthy ML / Privacy and trustworthy ML

1. ✅ [Federated learning](https://ferhatmetin34.github.io/data-science-notes/#federated)
2. ✅ [Differential privacy](https://ferhatmetin34.github.io/data-science-notes/#differential-privacy)
3. ✅ [Confidential computing, homomorphic encryption ve secure multi-party computation](https://ferhatmetin34.github.io/data-science-notes/#confidential) / Confidential computing, homomorphic encryption and secure multi-party computation
4. ✅ [Fairness ve bias in ML](https://ferhatmetin34.github.io/data-science-notes/#fairness) / Fairness and bias in ML
5. ✅ [Adversarial robustness](https://ferhatmetin34.github.io/data-science-notes/#adversarial)

### 26. Optimization ve Operations Research / Optimization and Operations Research

1. ✅ [Optimizasyon nedir? Problem türleri ve bölüm haritası](https://ferhatmetin34.github.io/data-science-notes/#opt-nedir) / What is optimization? Problem types and a map of the section
2. ✅ [Linear yöntemler: Linear programming ve simplex method](https://ferhatmetin34.github.io/data-science-notes/#linear-programming) / Linear methods: Linear programming and the simplex method
3. ✅ [Linear yöntemler: Integer ve mixed-integer programming](https://ferhatmetin34.github.io/data-science-notes/#integer-programming) / Linear methods: Integer and mixed-integer programming
4. ✅ [Linear yöntemler: Network optimization (transportation, assignment, shortest path)](https://ferhatmetin34.github.io/data-science-notes/#network-opt) / Linear methods: Network optimization (transportation, assignment, shortest path)
5. ✅ [Nonlinear yöntemler: Convex optimization ve duality](https://ferhatmetin34.github.io/data-science-notes/#convex-opt) / Nonlinear methods: Convex optimization and duality
6. ✅ [Nonlinear yöntemler: Dynamic programming](https://ferhatmetin34.github.io/data-science-notes/#dynamic-programming) / Nonlinear methods: Dynamic programming
7. ✅ [Nonlinear yöntemler: Stochastic optimization, queueing theory ve simulation](https://ferhatmetin34.github.io/data-science-notes/#stochastic-or) / Nonlinear methods: Stochastic optimization, queueing theory and simulation
8. ✅ [Nonlinear yöntemler: Bayesian optimization ve black-box optimization](https://ferhatmetin34.github.io/data-science-notes/#bayesian-opt) / Nonlinear methods: Bayesian optimization and black-box optimization

### 27. Heuristic ve metaheuristic algoritmalar / Heuristic and metaheuristic algorithms

1. ✅ [Heuristic search temelleri: greedy, local search, hill climbing](https://ferhatmetin34.github.io/data-science-notes/#heuristik-temel) / Heuristic search basics: greedy, local search, hill climbing
2. ✅ [Simulated annealing](https://ferhatmetin34.github.io/data-science-notes/#simulated-annealing)
3. ✅ [Tabu search ve iterated local search](https://ferhatmetin34.github.io/data-science-notes/#tabu-search) / Tabu search and iterated local search
4. ✅ [Genetic algorithms ve evolutionary computation](https://ferhatmetin34.github.io/data-science-notes/#genetic-algorithm) / Genetic algorithms and evolutionary computation
5. ✅ [Particle swarm optimization (PSO)](https://ferhatmetin34.github.io/data-science-notes/#pso)
6. ✅ [Ant colony optimization (ACO)](https://ferhatmetin34.github.io/data-science-notes/#ant-colony)
7. ✅ [Artificial bee colony (ABC) ve diğer swarm algoritmaları](https://ferhatmetin34.github.io/data-science-notes/#bee-colony) / Artificial bee colony (ABC) and other swarm algorithms
8. ✅ [Fuzzy logic ve fuzzy inference systems](https://ferhatmetin34.github.io/data-science-notes/#bulanik-mantik) / Fuzzy logic and fuzzy inference systems
9. ✅ [Metaheuristic'leri karşılaştırmak ve uygulamak](https://ferhatmetin34.github.io/data-science-notes/#metaheuristik-uygulama) / Comparing and applying metaheuristics

### 28. Data engineering'e giriş / Introduction to data engineering

1. ✅ [Data engineering nedir: data lifecycle ve roller](https://ferhatmetin34.github.io/data-science-notes/#de-nedir) / What data engineering is: the data lifecycle and roles
2. ✅ [Linux command line ve shell scripting](https://ferhatmetin34.github.io/data-science-notes/#linux) / The Linux command line and shell scripting
3. ✅ [Git ve GitHub: versiyon kontrolü](https://ferhatmetin34.github.io/data-science-notes/#git) / Git and GitHub: version control
4. ✅ [Python for data engineering](https://ferhatmetin34.github.io/data-science-notes/#python-de)
5. ✅ [Networking temelleri: client-server, HTTP, REST API](https://ferhatmetin34.github.io/data-science-notes/#network) / Networking basics: client-server, HTTP, REST APIs
6. ✅ [Containers: Docker ve Docker Compose](https://ferhatmetin34.github.io/data-science-notes/#docker) / Containers: Docker and Docker Compose

### 29. Database ve data modeling / Databases and data modeling

1. ✅ [SQL ve veritabanı araçları](https://ferhatmetin34.github.io/data-science-notes/#sql) / SQL and database tools
2. ✅ [OLTP vs OLAP, row vs columnar storage](https://ferhatmetin34.github.io/data-science-notes/#oltp-olap)
3. ✅ [Relational modeling: ER diagram, normalization, ACID](https://ferhatmetin34.github.io/data-science-notes/#iliskisel-model) / Relational modeling: ER diagrams, normalization, ACID
4. ✅ [NoSQL databases](https://ferhatmetin34.github.io/data-science-notes/#nosql)
5. ✅ [Elasticsearch ve arama motorları](https://ferhatmetin34.github.io/data-science-notes/#arama-motorlari) / Elasticsearch and search engines
6. ✅ [Dimensional modeling: star schema, snowflake, SCD](https://ferhatmetin34.github.io/data-science-notes/#boyutsal-model) / Dimensional modeling: star schema, snowflake, SCDs
7. ✅ [Data formats: CSV, JSON, Avro, Parquet](https://ferhatmetin34.github.io/data-science-notes/#veri-formatlari)

### 30. System design ve distributed systems / System design and distributed systems

1. ✅ [System design temelleri: latency, throughput, scalability, availability](https://ferhatmetin34.github.io/data-science-notes/#system-design) / System design basics: latency, throughput, scalability, availability
2. ✅ [Architecture styles: monolith, microservices, event-driven](https://ferhatmetin34.github.io/data-science-notes/#mimari-stiller)
3. ✅ [Load balancing, caching, CDN ve rate limiting](https://ferhatmetin34.github.io/data-science-notes/#cache-lb) / Load balancing, caching, CDNs and rate limiting
4. ✅ [Replication, sharding ve consistent hashing](https://ferhatmetin34.github.io/data-science-notes/#replication-sharding) / Replication, sharding and consistent hashing
5. ✅ [CAP theorem, consistency models ve fault tolerance](https://ferhatmetin34.github.io/data-science-notes/#cap) / The CAP theorem, consistency models and fault tolerance

### 31. Data storage architecture

1. ✅ [Data warehouse](https://ferhatmetin34.github.io/data-science-notes/#dwh) / Data warehouses
2. ✅ [Trino/Presto ve MPP mimarisi](https://ferhatmetin34.github.io/data-science-notes/#trino-mpp) / Trino/Presto and the MPP architecture
3. ✅ [Data lake ve object storage](https://ferhatmetin34.github.io/data-science-notes/#data-lake) / Data lakes and object storage
4. ✅ [Lakehouse, open table formats ve medallion architecture](https://ferhatmetin34.github.io/data-science-notes/#lakehouse) / Lakehouses, open table formats and the medallion architecture
5. ✅ [Data architecture patterns: Lambda, Kappa, data mesh, data fabric](https://ferhatmetin34.github.io/data-science-notes/#veri-mimarileri)

### 32. Data pipelines

1. ✅ [ETL vs ELT ve pipeline patterns](https://ferhatmetin34.github.io/data-science-notes/#etl-elt) / ETL vs ELT and pipeline patterns
2. ✅ [Data ingestion ve Change Data Capture (CDC)](https://ferhatmetin34.github.io/data-science-notes/#ingestion) / Data ingestion and Change Data Capture (CDC)
3. ✅ [Analytics engineering ve dbt](https://ferhatmetin34.github.io/data-science-notes/#dbt) / Analytics engineering and dbt
4. ✅ [Workflow orchestration: DAG ve Airflow](https://ferhatmetin34.github.io/data-science-notes/#orchestration) / Workflow orchestration: DAGs and Airflow
5. ✅ [Data quality, observability ve data contracts](https://ferhatmetin34.github.io/data-science-notes/#data-quality) / Data quality, observability and data contracts

### 33. Big data ve streaming / Big data and streaming

1. ✅ [Distributed processing: Hadoop, HDFS, MapReduce](https://ferhatmetin34.github.io/data-science-notes/#mapreduce)
2. ✅ [Apache Spark](https://ferhatmetin34.github.io/data-science-notes/#spark)
3. ✅ [Stream processing kavramları](https://ferhatmetin34.github.io/data-science-notes/#streaming-temel) / Stream processing concepts
4. ✅ [Message queues ve Apache Kafka](https://ferhatmetin34.github.io/data-science-notes/#kafka) / Message queues and Apache Kafka
5. ✅ [Stream processing engines ve real-time analytics](https://ferhatmetin34.github.io/data-science-notes/#stream-engine) / Stream processing engines and real-time analytics

### 34. Cloud, DevOps ve governance / Cloud, DevOps and governance

1. ✅ [Cloud computing temelleri](https://ferhatmetin34.github.io/data-science-notes/#cloud) / Cloud computing basics
2. ✅ [Infrastructure as Code: Terraform](https://ferhatmetin34.github.io/data-science-notes/#terraform)
3. ✅ [CI/CD ve DataOps](https://ferhatmetin34.github.io/data-science-notes/#ci-cd) / CI/CD and DataOps
4. ✅ [Kubernetes temelleri](https://ferhatmetin34.github.io/data-science-notes/#kubernetes) / Kubernetes basics
5. ✅ [Data governance, security ve compliance](https://ferhatmetin34.github.io/data-science-notes/#governance) / Data governance, security and compliance
6. ✅ [Cost optimization (FinOps)](https://ferhatmetin34.github.io/data-science-notes/#finops)

### 35. ML system architecture

1. ✅ [ML system architecture: feature store, batch vs online serving, vector databases](https://ferhatmetin34.github.io/data-science-notes/#ml-sistem) / ML system architecture: feature stores, batch vs online serving, vector databases
2. ✅ [Uçtan uca proje: e-ticaret real-time data platform](https://ferhatmetin34.github.io/data-science-notes/#de-proje) / End-to-end project: an e-commerce real-time data platform

### 36. MLOps ve deployment / MLOps and deployment

1. ✅ [MLOps nedir, ML lifecycle](https://ferhatmetin34.github.io/data-science-notes/#mlops) / What MLOps is, the ML lifecycle
2. ✅ [Reproducibility, versioning ve experiment tracking (MLflow)](https://ferhatmetin34.github.io/data-science-notes/#reproducibility) / Reproducibility, versioning and experiment tracking (MLflow)
3. ✅ [Deployment architectures, Docker ve cloud](https://ferhatmetin34.github.io/data-science-notes/#deployment) / Deployment architectures, Docker and the cloud
4. ✅ [Testing, monitoring ve drift](https://ferhatmetin34.github.io/data-science-notes/#izleme) / Testing, monitoring and drift
5. ✅ [PSI ve CSI: dağılım kayması](https://ferhatmetin34.github.io/data-science-notes/#psi-csi) / PSI and CSI: measuring distribution shift

### 37. Araçlar ve tekrar / Tools and review

1. ✅ [Temel kavramlar sözlüğü](https://ferhatmetin34.github.io/data-science-notes/#kavramlar) / Glossary of core concepts
2. ✅ [Time complexity ve Big-O](https://ferhatmetin34.github.io/data-science-notes/#karmasiklik) / Time complexity and Big-O
3. ✅ [Hızlı tekrar soruları](https://ferhatmetin34.github.io/data-science-notes/#tekrar) / Quick review questions
4. ✅ [Kaynaklar ve ileri okuma](https://ferhatmetin34.github.io/data-science-notes/#kaynaklar) / Sources and further reading

## Files

Plain static files, no build step. Served with GitHub Pages from the repository root.

- `curriculum.js`: topic order and titles
- `content/tr/`, `content/en/`: topic pages in Markdown (`<!-- sim -->` and `<!-- fig:name -->` mark where interactive parts go)
- `sims.js`: simulations and figures
- `app.js`: rendering and routing

Run locally: `python -m http.server`, then open http://localhost:8000
