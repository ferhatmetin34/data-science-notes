## Why this topic?

Data is about people. A model's decision can decide whether someone gets a loan, is called for an interview, or which news they see. Even a technically flawless project can harm people: through data collected without permission, a model that repeats past discrimination, or a misleading chart. This topic collects the questions to ask at the start and the end of every project.

> **In real life:** When a pharmacist hands you a medicine, they do not only think "does this drug help this illness?" They also think "what other drugs does this person take, is the prescription really theirs, I must not share this with anyone". A data scientist's responsibility does not end with the model's accuracy either.

## Personal data and consent

**Personal data** is any information that can identify a person directly or indirectly: name, phone, e-mail, but also location history, device IDs, IP addresses. **Special category (sensitive) data** is protected more strictly: health, religion, ethnic origin, biometrics, political opinion and so on.

In Türkiye, KVKK (Personal Data Protection Law No. 6698) governs this area; in Europe, the GDPR. Always ask an expert for the legal details, but these are the basic principles a data scientist should know:

| Principle | Meaning | In practice |
|---|---|---|
| **Lawfulness and transparency** | Tell people why you process their data | A privacy notice, explicit consent where needed |
| **Purpose limitation** | Do not use data beyond the purpose you collected it for | Do not use an address collected for billing in marketing without permission |
| **Data minimisation** | Collect only what is needed | Do not ask for a birth date if an age band is enough |
| **Accuracy** | Keep data correct and up to date | A process for correction requests |
| **Storage limitation** | Do not keep it longer than needed | A deletion and anonymisation schedule |
| **Security** | Protect it from unauthorised access | Access control, encryption, logging |
| **The person's rights** | Access, correction, deletion, objection | When a customer says "delete my data", can you? |

## Anonymization and pseudonymization

- **Pseudonymization:** replacing a name with a code (Ayşe → K-1042). Someone holding the key table can find the person again; the data is still personal data.
- **Anonymization:** making it so that **no one can re-identify** the person with reasonable effort.

Anonymization is harder than it looks. Deleting names is not enough: the combination of postcode, birth date and sex alone can identify most people in a population. Someone who links these fields with another dataset (a voter register, for example) can tie "anonymous" health records back to people. This risk is called **re-identification**.

Techniques used: generalisation (age band instead of age, province instead of full address), suppressing rare combinations (k-anonymity: at least k people in every combination), adding noise (differential privacy, covered in the Privacy part).

> **In real life:** In a small town, "45 years old, female, cardiologist" may point to exactly one person. Even without the name, everyone knows who it is. Before releasing an anonymous dataset, ask "how many people share this combination?"

## Bias and fairness: a short look

A model learns from the past; if the past was unfair, the model learns the unfairness and can even amplify it. And because there is less data about some groups, the model may make more mistakes for them.

"Fair" has no single mathematical definition. Two common ones:

- **Demographic parity:** the approval rate is equal in every group.
- **Equal opportunity:** among people who "deserve" it (for example, who would repay the loan), the approval rate (TPR) is equal in every group.

When base rates differ between groups, these definitions usually **cannot hold at the same time**. See it in the simulation below.

<!-- sim:fairness0 -->

Applying the same threshold (0.55) to everyone looks neutral. But in this example about 80% of would-be repayers are approved in Group A, and only about 55% in Group B. Which definition to choose is not a technical decision: it must be made with legal, business and the affected people. Details are in the Privacy, fairness and security part.

## Misleading analysis: ways to lie with data

Ethics is not only about collecting data; how you present results is an ethical question too.

**Misleading charts:**

- Starting the y-axis above zero so a 2% difference looks like a huge cliff.
- Picking only the time range that suits you.
- Scaling areas and volumes wrongly (3D pie charts).

**p-hacking and cherry picking:**

- Running 20 different tests and reporting only the "significant" one. At a 5% threshold, one in 20 tests is expected to come out significant by chance even with no real effect.
- Collecting data until the result becomes "significant" and stopping there.
- Removing and adding outliers until the result goes the desired way.

> **In real life:** An energy drink company says "our product improves concentration". Behind it, 15 different measurements were taken (attention, memory, reaction time…), only one came out significant, and that one is used in the advert. The other 14 are never mentioned.

## Problems: how to detect them, how to fix them

**1. Data is used beyond the purpose it was collected for.**
- *Detect:* the answer to "what did we tell people when we collected this?" does not cover the new use.
- *Fix:* keep a data inventory with recorded purposes; ask the legal team about a new use, get new consent or anonymise if needed.

**2. "Anonymous" data is actually identifiable.**
- *Detect:* count combinations of quasi-identifiers (age, sex, postcode, profession); are there combinations with a single person?
- *Fix:* generalisation, suppressing rare combinations (k-anonymity), adding noise (differential privacy), restricting access.

**3. The model is systematically worse for one group.**
- *Detect:* report metrics (accuracy, TPR, FPR, calibration) **broken down by group**; a single average hides gaps.
- *Fix:* more and better data for that group; examine problem features (proxies: a postcode can stand in for ethnic origin); fairness constraints or group-specific thresholds (within the legal framework); human oversight.

**4. Many tests, one "successful" result.**
- *Detect:* the number of tests run is not reported; there was no plan before the analysis.
- *Fix:* write the analysis plan in advance (pre-registration); report all tests; multiple testing correction (Bonferroni, FDR; in the Hypothesis testing part).

## A short ethics checklist for every project

1. Do we have a legal basis, and do people know, to collect this data and use it for this purpose?
2. Are we using the least data we really need?
3. Whom is data missing about, and for whom might the model be less accurate?
4. If the model is wrong, who is affected and how? Is there a way to appeal?
5. When presenting results, do we state uncertainty and limitations openly?
6. Would we be uncomfortable explaining this project to the people it affects?

## Common mistakes

- **Leaving ethics to the end of the project.** Fixing things after data is collected and the model is built costs far more.
- **Thinking "I dropped the sensitive column, so the model is neutral".** Other columns (postcode, school, shopping history) can carry the same information.
- **Treating "legal" and "ethical" as the same.** A legal practice can still harm people.

## Test yourself

<details><summary><b>1. A company deletes the names in its customer list, replaces them with random codes and shares the data with a partner. It keeps the code-to-name table itself. Is this data anonymous?</b></summary>

No, it is pseudonymized. With the key table people can be found again; other columns (address, birth date) can identify them too. The data is still personal data and sharing it must be judged accordingly.
</details>

<details><summary><b>2. A hiring model was trained without the gender column, yet it still gives women lower scores. How can that be?</b></summary>

Proxy variables: certain schools, clubs, hobbies or career gaps can correlate with gender. If the model imitates past hiring decisions, it learns their bias through these stand-in variables.
</details>

<details><summary><b>3. An analyst runs A/B tests in 20 different customer segments and finds p = 0.03 in one. The report presents only this segment as "the campaign works in this segment". What is wrong?</b></summary>

Multiple testing / p-hacking. Even with no real effect, about one in 20 tests is expected to give p < 0.05. All tests must be reported, a multiple testing correction applied, and the finding confirmed with a new test.
</details>
