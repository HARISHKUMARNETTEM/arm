"""
Model Training for Customer Churn Prediction
Trains multiple ML models with SMOTE for class balance
Removed leaky features: order_velocity_30d, order_velocity_90d
"""

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (classification_report, confusion_matrix, roc_auc_score, 
                             roc_curve, precision_recall_curve, f1_score, accuracy_score)
from imblearn.over_sampling import SMOTE  # For class balance
import xgboost as xgb
import lightgbm as lgb
import pickle
import warnings
warnings.filterwarnings('ignore')

print("="*80)
print("CUSTOMER CHURN PREDICTION - MODEL TRAINING")
print("="*80)

# ============================================================================
# 1. LOAD PREPARED DATA
# ============================================================================
print("\n[1/7] Loading prepared data...")

import os
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
df = pd.read_csv(os.path.join(BASE_DIR, 'churn_data_prepared.csv'))
print(f"✓ Loaded {len(df):,} samples with {df.shape[1]-1} features")
print(f"✓ Churn rate: {df['churned'].mean()*100:.2f}%")

# Separate features and target
X = df.drop('churned', axis=1)
y = df['churned']

print(f"✓ Features shape: {X.shape}")
print(f"✓ Target distribution:")
print(f"  - Active (0): {(y==0).sum():,} ({(y==0).mean()*100:.1f}%)")
print(f"  - Churned (1): {(y==1).sum():,} ({(y==1).mean()*100:.1f}%)")

# ============================================================================
# 2. TRAIN/TEST SPLIT
# ============================================================================
print("\n[2/7] Splitting data...")

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

print(f"✓ Training set: {len(X_train):,} samples")
print(f"✓ Test set: {len(X_test):,} samples")

# ============================================================================
# 3. FEATURE SCALING
# ============================================================================
print("\n[3/7] Scaling features...")

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

print("✓ Features scaled using StandardScaler")

# ============================================================================
# 4. APPLY SMOTE FOR CLASS BALANCE
# ============================================================================
print("\n[4/8] Applying SMOTE for class balance...")

print(f"Before SMOTE:")
print(f"  - Training samples: {len(X_train_scaled):,}")
print(f"  - Active (0): {(y_train==0).sum():,} ({(y_train==0).mean()*100:.1f}%)")
print(f"  - Churned (1): {(y_train==1).sum():,} ({(y_train==1).mean()*100:.1f}%)")

smote = SMOTE(random_state=42, sampling_strategy='auto')
X_train_balanced, y_train_balanced = smote.fit_resample(X_train_scaled, y_train)

print(f"\nAfter SMOTE:")
print(f"  - Training samples: {len(X_train_balanced):,}")
print(f"  - Active (0): {(y_train_balanced==0).sum():,} ({(y_train_balanced==0).mean()*100:.1f}%)")
print(f"  - Churned (1): {(y_train_balanced==1).sum():,} ({(y_train_balanced==1).mean()*100:.1f}%)")
print("✓ Classes balanced using SMOTE")

# ============================================================================
# 5. TRAIN MODELS
# ============================================================================
print("\n[5/8] Training models with balanced data...")

models = {}
results = {}

# 5.1 Logistic Regression
print("\n  [5.1] Training Logistic Regression...")
lr = LogisticRegression(random_state=42, max_iter=1000)
lr.fit(X_train_balanced, y_train_balanced)
models['Logistic Regression'] = lr

y_pred_lr = lr.predict(X_test_scaled)
y_proba_lr = lr.predict_proba(X_test_scaled)[:, 1]

results['Logistic Regression'] = {
    'accuracy': accuracy_score(y_test, y_pred_lr),
    'f1': f1_score(y_test, y_pred_lr),
    'auc_roc': roc_auc_score(y_test, y_proba_lr),
    'y_pred': y_pred_lr,
    'y_proba': y_proba_lr
}
print(f"  ✓ AUC-ROC: {results['Logistic Regression']['auc_roc']:.4f}")

# 5.2 Random Forest
print("\n  [5.2] Training Random Forest...")
rf = RandomForestClassifier(
    n_estimators=100, 
    max_depth=10,
    random_state=42,
    n_jobs=-1
)
rf.fit(X_train, y_train)
models['Random Forest'] = rf

y_pred_rf = rf.predict(X_test)
y_proba_rf = rf.predict_proba(X_test)[:, 1]

results['Random Forest'] = {
    'accuracy': accuracy_score(y_test, y_pred_rf),
    'f1': f1_score(y_test, y_pred_rf),
    'auc_roc': roc_auc_score(y_test, y_proba_rf),
    'y_pred': y_pred_rf,
    'y_proba': y_proba_rf
}
print(f"  ✓ AUC-ROC: {results['Random Forest']['auc_roc']:.4f}")

# 5.3 XGBoost
print("\n  [5.3] Training XGBoost...")
scale_pos_weight = (y_train_balanced == 0).sum() / (y_train_balanced == 1).sum()
xgb_model = xgb.XGBClassifier(
    n_estimators=100,
    max_depth=6,
    learning_rate=0.1,
    scale_pos_weight=1.0,  # Already balanced with SMOTE
    random_state=42,
    eval_metric='logloss'
)
xgb_model.fit(X_train, y_train)
models['XGBoost'] = xgb_model

y_pred_xgb = xgb_model.predict(X_test)
y_proba_xgb = xgb_model.predict_proba(X_test)[:, 1]

results['XGBoost'] = {
    'accuracy': accuracy_score(y_test, y_pred_xgb),
    'f1': f1_score(y_test, y_pred_xgb),
    'auc_roc': roc_auc_score(y_test, y_proba_xgb),
    'y_pred': y_pred_xgb,
    'y_proba': y_proba_xgb
}
print(f"  ✓ AUC-ROC: {results['XGBoost']['auc_roc']:.4f}")

# 5.4 LightGBM
print("\n  [5.4] Training LightGBM...")
lgb_model = lgb.LGBMClassifier(
    n_estimators=100,
    max_depth=6,
    learning_rate=0.1,
    random_state=42,
    verbose=-1
)
lgb_model.fit(X_train, y_train)
models['LightGBM'] = lgb_model

y_pred_lgb = lgb_model.predict(X_test)
y_proba_lgb = lgb_model.predict_proba(X_test)[:, 1]

results['LightGBM'] = {
    'accuracy': accuracy_score(y_test, y_pred_lgb),
    'f1': f1_score(y_test, y_pred_lgb),
    'auc_roc': roc_auc_score(y_test, y_proba_lgb),
    'y_pred': y_pred_lgb,
    'y_proba': y_proba_lgb
}
print(f"  ✓ AUC-ROC: {results['LightGBM']['auc_roc']:.4f}")

# ============================================================================
# 6. CROSS-VALIDATION
# ============================================================================
print("\n[6/8] Performing cross-validation...")

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

for model_name, model in models.items():
    if 'Logistic' in model_name:
        # Use scaled data for logistic regression
        cv_scores = cross_val_score(model, X, y, cv=cv, scoring='roc_auc')
    else:
        cv_scores = cross_val_score(model, X, y, cv=cv, scoring='roc_auc')
    
    print(f"\n{model_name}:")
    print(f"  CV AUC-ROC: {cv_scores.mean():.4f} (+/- {cv_scores.std()*2:.4f})")

# ============================================================================
# 7. MODEL COMPARISON
# ============================================================================
print("\n[7/8] Comparing models...")

comparison_df = pd.DataFrame({
    'Model': list(results.keys()),
    'Accuracy': [results[m]['accuracy'] for m in results.keys()],
    'F1-Score': [results[m]['f1'] for m in results.keys()],
    'AUC-ROC': [results[m]['auc_roc'] for m in results.keys()]
}).sort_values('AUC-ROC', ascending=False)

print("\n" + "="*80)
print("MODEL COMPARISON")
print("="*80)
print(comparison_df.to_string(index=False))
print("="*80)

# Select best model
best_model_name = comparison_df.iloc[0]['Model']
best_model = models[best_model_name]
best_auc = comparison_df.iloc[0]['AUC-ROC']

print(f"\n✓ Best model: {best_model_name} (AUC-ROC: {best_auc:.4f})")

# ============================================================================
# 8. SAVE MODELS AND RESULTS
# ============================================================================
print("\n[8/8] Saving models and results...")

# Create directories
import os
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RESULTS_DIR = os.path.join(BASE_DIR, 'results')
os.makedirs(RESULTS_DIR, exist_ok=True)

# Save best model
with open(os.path.join(BASE_DIR, 'best_model.pkl'), 'wb') as f:
    pickle.dump(best_model, f)
print(f"✓ Saved best model: {os.path.join(BASE_DIR, 'best_model.pkl')}")

# Save scaler
with open(os.path.join(BASE_DIR, 'scaler.pkl'), 'wb') as f:
    pickle.dump(scaler, f)
print(f"✓ Saved scaler: {os.path.join(BASE_DIR, 'scaler.pkl')}")

# Save model comparison
comparison_df.to_csv(os.path.join(RESULTS_DIR, 'model_comparison.csv'), index=False)
print(f"✓ Saved comparison: {os.path.join(RESULTS_DIR, 'model_comparison.csv')}")

# Save best model name
with open(os.path.join(BASE_DIR, 'best_model_name.txt'), 'w') as f:
    f.write(best_model_name)

# Generate detailed classification report for best model
print(f"\n{'='*80}")
print(f"DETAILED REPORT - {best_model_name}")
print(f"{'='*80}")
print(classification_report(y_test, results[best_model_name]['y_pred'], 
                          target_names=['Active', 'Churned']))

# Save classification report
report_path = os.path.join(RESULTS_DIR, f'classification_report_{best_model_name.replace(" ", "_")}.txt')
with open(report_path, 'w') as f:
    f.write(f"Classification Report - {best_model_name}\n")
    f.write("="*80 + "\n\n")
    f.write(classification_report(y_test, results[best_model_name]['y_pred'], 
                                 target_names=['Active', 'Churned']))

print(f"\n{'='*80}")
print("MODEL TRAINING SUMMARY")
print(f"{'='*80}")
print(f"Models trained: {len(models)}")
print(f"Best model: {best_model_name}")
print(f"Best AUC-ROC: {best_auc:.4f}")
print(f"Test samples: {len(y_test):,}")
print(f"{'='*80}")
print("\n✓ Model training complete! Ready for evaluation and visualization.\n")

# Save all results for visualization script
with open(os.path.join(RESULTS_DIR, 'training_results.pkl'), 'wb') as f:
    pickle.dump({
        'results': results,
        'y_test': y_test,
        'X_test': X_test,
        'feature_names': X.columns.tolist(),
        'best_model_name': best_model_name
    }, f)
print("✓ Saved training results for visualization")
