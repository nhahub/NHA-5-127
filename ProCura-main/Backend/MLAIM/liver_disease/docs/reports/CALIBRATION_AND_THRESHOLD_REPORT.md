# Calibration, Prevalence, & Threshold Optimization Report — Liver Disease Model

> **Verification Basis**: Every value in this report was generated from actual execution on `data/processed/train.csv` (`n = 456`) and single-pass evaluation on `data/processed/test.csv` (`n = 114`) via `scripts/run_remediation_audit.py`, saved in `artifacts/reports/nested_cv_benchmark.json` and `artifacts/reports/calibration_and_threshold_report.json`.

---

## 1. Nested 5×5 Stratified CV Audit (Selection-Bias-Free)

To eliminate optimistic hyperparameter selection bias from tuning and evaluating on the same 5-fold pool (`5×3 Repeated CV` reported `ROC-AUC = 0.7417`), an independent **Nested 5×5 Stratified CV** (`X_train` only, `n = 456`, shuffled inner & outer folds) was executed with hyperparameter search, soft-voting assembly, and probability calibration performed strictly inside each outer training fold:

| Candidate | Fold ROC-AUC (Mean ± SD) | Pooled OOF ROC-AUC | Pooled OOF PR-AUC | Pooled Brier | Pooled Log-Loss | Uniform ECE | Uniform MCE | Calibration Slope |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `SoftVoting_ET_RF_LR_Sigmoid` | `0.7246 ± 0.0462` | `0.7212` | `0.8792` | `0.1822` | `0.5347` | `0.0487` | `0.7465` | `0.9729` |
| `LogisticRegression` | `0.7242 ± 0.0375` | `0.7068` | `0.8683` | `0.2062` | `0.5872` | `0.1466` | `0.2839` | `0.7897` |
| **`SoftVoting_ET_RF_LR` (Frozen)** | **`0.7213 ± 0.0477`** | **`0.7167`** | **`0.8785`** | **`0.1857`** | **`0.5376`** | **`0.0740`** | **`0.3810`** | **`0.9407`** |
| `SoftVoting_ET_RF_LR_Isotonic` | `0.7185 ± 0.0399` | `0.7141` | `0.8741` | `0.1876` | `0.5475` | `0.0548` | `0.9091` | `0.5560` |
| `ExtraTrees` | `0.7163 ± 0.0527` | `0.7052` | `0.8742` | `0.1872` | `0.5397` | `0.0633` | `0.2231` | `0.7865` |
| `ExtraTrees_Sigmoid` | `0.7128 ± 0.0511` | `0.7086` | `0.8733` | `0.1853` | `0.5433` | `0.0622` | `0.7577` | `0.9475` |
| `ExtraTrees_Isotonic` | `0.7078 ± 0.0407` | `0.7026` | `0.8631` | `0.1879` | `0.5876` | `0.0767` | `0.8338` | `0.3969` |
| `RandomForest` | `0.7077 ± 0.0496` | `0.7067` | `0.8689` | `0.1913` | `0.5530` | `0.0703` | `0.8530` | `0.7151` |
| `HistGradientBoosting` | `0.6965 ± 0.0451` | `0.6958` | `0.8613` | `0.1953` | `0.5711` | `0.0714` | `0.4901` | `0.5490` |
| `GradientBoosting` | `0.6911 ± 0.0527` | `0.6928` | `0.8533` | `0.1904` | `0.5579` | `0.0521` | `0.7375` | `0.7229` |

### Key Conclusions from Nested CV
1. **Selection Bias Quantified**: Unbiased Nested 5×5 CV places `SoftVoting_ET_RF_LR` at `0.7213 ± 0.0477` ROC-AUC (~2.0% lower than the non-nested `0.7417` estimate, and ~8.5% lower than the `n=114` holdout variance peak of `0.8066`). **Nested CV (`~0.72`) is the conservative expected generalization performance.**
2. **Model Retention Justification**: `LogisticRegression` matches fold ROC-AUC (`0.7242`) within `0.0029`, but degrades pooled OOF ROC-AUC (`0.7068`), Brier (`0.2062`), and ECE (`0.1466`) because inner CV often picks `class_weight="balanced"`. `SoftVoting_ET_RF_LR` retains the best trade-off across discrimination, Brier, calibration slope (`0.9407`), and stability.
3. **Calibration Method Analysis**:
   - **Isotonic Regression** visibly overfits (`n=456`), degrading calibration slope (`0.5560` on SoftVoting, `0.3969` on ExtraTrees) and worsening Brier & Log-Loss.
   - **Platt Scaling (`sigmoid`)** slightly improves Nested-CV Brier (`0.1857 -> 0.1822`, `-0.0035`) and ECE (`0.0740 -> 0.0487`), but did not meet the replacement threshold (`>= 0.005` Brier gain), and the frozen uncalibrated `SoftVoting_ET_RF_LR` already achieves `Brier=0.1770`, `ECE=0.0358`, `Slope=1.021` on 5-fold OOF.

---

## 2. Frozen Pipeline Calibration Diagnostics (`SoftVoting_ET_RF_LR`)

Reliability diagram saved at `artifacts/reports/figures/oof_and_test_calibration_curve.png`:

| Partition | `n` | Brier Score | Log-Loss | ECE (10 Uniform) | MCE (10 Uniform) | ECE (Quantile) | Mean Pred | Obs. Prevalence | Calibration-in-the-Large | Intercept | Slope |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **5-Fold OOF (`train.csv`)** | 456 | `0.1770` | `0.5166` | `0.0358` | `0.1764` | `0.0373` | `0.6925` | `0.7127` | `-0.0202` | `+0.1016` | `1.0210` |
| **Holdout Test (`test.csv`)** | 114 | `0.1571` | `0.4609` | `0.0460` | `0.2795` | `0.0649` | `0.7245` | `0.7105` | `+0.0139` | `-0.2964` | `1.3467` |

*(Note: Holdout Test MCE `0.2795` comes from a single observation in the `[0.2, 0.3)` bin.)*

---

## 3. Prevalence Mismatch & Score Semantics

The ILPD dataset reflects a **hepatology referral-clinic cohort with ~71.3% positive prevalence** (`406/570` deduplicated; `325/456 = 0.7127` in `train.csv`). No verified target prevalence exists for general screening or external hospital populations in this project, and **no prevalence value has been invented**.

Therefore, this system strictly distinguishes three non-interchangeable quantities:
1. **Model Score (`model_score` / `probability`, `score_type = "uncalibrated_ilpd_model_score"`)**: Relative ranking score learned under ILPD's `71.3%` prior (`is_clinically_calibrated = false`).
2. **Calibrated Model Probability**: Probability calibrated strictly to the source dataset's own prior (~`71.3%`). Calibration alone **does not** correct prior-probability shift when deployed in a lower-prevalence population.
3. **Clinical Risk Probability**: Real-world absolute risk in a target clinical population after external validation and prior/recalibration adjustment — **not available in this academic prototype**.

---

## 4. Multi-Objective Threshold Trade-Off Analysis (OOF Validation Only, `n = 456`)

All candidate thresholds (`0.15` to `0.85`, step `0.01`) were evaluated strictly on out-of-fold validation predictions (`X_test` was never used for threshold selection):

| Objective | Threshold | Recall (Sens.) | Specificity | Precision | FPR | FNR | F1 | Balanced Acc. | CM (`TN, FP, FN, TP`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `max_f1` *(degenerate trap)* | `0.15` | `1.0000` | `0.0000` | `0.7127` | `1.0000` | `0.0000` | `0.8323` | `0.5000` | `0, 131, 0, 325` |
| `high_sensitivity_recall_ge_0_90` | `0.48` | `0.9108` | `0.2901` | `0.7609` | `0.7099` | `0.0892` | `0.8291` | `0.6004` | `38, 93, 29, 296` |
| `default_0_50` | `0.50` | `0.8738` | `0.2977` | `0.7553` | `0.7023` | `0.1262` | `0.8103` | `0.5858` | `39, 92, 41, 284` |
| **`screening_utility_spec_ge_0_50` (Selected)** | **`0.57`** | **`0.7600`** | **`0.5038`** | **`0.7917`** | **`0.4962`** | **`0.2400`** | **`0.7755`** | **`0.6319`** | **`66, 65, 78, 247`** |
| `youden_j` | `0.77` | `0.4831` | `0.8855` | `0.9128` | `0.1145` | `0.5169` | `0.6318` | `0.6843` | `116, 15, 168, 157` |

### Why `0.57` Is Retained & How `RISK_THRESHOLDS` Align
- `max_f1` collapses to `0.15` (`Specificity = 0.0000`, predicting all patients positive because prevalence is `71.3%`).
- `default_0_50` suffers `70.2%` False Positive Rate (`Specificity = 0.2977`).
- `youden_j` (`0.77`) pushes `FNR` to `51.7%` (missing over half of liver disease cases).
- **`0.57`** (`max 0.5*Recall + 0.5*F1` with `Specificity >= 0.50` guardrail) balances disease capture (`OOF Recall = 76.0%`, `Holdout Recall = 81.5%`) with non-trivial negative rejection (`OOF Specificity = 50.4%`, `Holdout Specificity = 51.5%`).
- **Risk Band Clarification**: `Low` (`< 0.35`), `Moderate` (`0.35 – < 0.65`), and `High` (`>= 0.65`) describe continuous score magnitude; `Moderate` intentionally spans a borderline band straddling the `0.57` binary classification cutoff.
