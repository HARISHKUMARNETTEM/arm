"""
Comprehensive Visualizations for Churn Prediction Model
Generates all charts and metrics for model evaluation
"""

import matplotlib
matplotlib.use('Agg')  # Use non-interactive backend

import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.metrics import (confusion_matrix, roc_curve, auc, 
                             precision_recall_curve, classification_report)
import pickle
import os

# Set style
sns.set_style("whitegrid")
plt.rcParams['figure.figsize'] = (12, 8)
plt.rcParams['font.size'] = 10

print("="*80)
print("GENERATING VISUALIZATIONS AND METRICS")
print("="*80)

# Load results
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
RESULTS_DIR = os.path.join(BASE_DIR, 'results')

with open(os.path.join(RESULTS_DIR, 'training_results.pkl'), 'rb') as f:
    results_data = pickle.load(f)

results = results_data['results']
y_test = results_data['y_test']
X_test = results_data['X_test']
feature_names = results_data['feature_names']
best_model_name = results_data['best_model_name']

# Load best model
with open(os.path.join(BASE_DIR, 'best_model.pkl'), 'rb') as f:
    best_model = pickle.load(f)

print(f"\nBest Model: {best_model_name}")
print(f"Features: {len(feature_names)}")
print(f"Test Samples: {len(y_test)}")

# ============================================================================
# 1. CONFUSION MATRIX
# ============================================================================
print("\n[1/8] Creating Confusion Matrix...")

fig, axes = plt.subplots(2, 2, figsize=(16, 12))
fig.suptitle('Confusion Matrices - All Models', fontsize=16, fontweight='bold')

for idx, (model_name, model_results) in enumerate(results.items()):
    ax = axes[idx // 2, idx % 2]
    
    cm = confusion_matrix(y_test, model_results['y_pred'])
    
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', ax=ax,
                xticklabels=['Active', 'Churned'],
                yticklabels=['Active', 'Churned'])
    
    ax.set_title(f'{model_name}\nAUC-ROC: {model_results["auc_roc"]:.4f}', 
                 fontweight='bold')
    ax.set_ylabel('True Label')
    ax.set_xlabel('Predicted Label')

plt.tight_layout()
plt.savefig(os.path.join(RESULTS_DIR, '1_confusion_matrices.png'), dpi=300, bbox_inches='tight')
print(f"✓ Saved: {os.path.join(RESULTS_DIR, '1_confusion_matrices.png')}")
plt.close()

# ============================================================================
# 2. ROC CURVES
# ============================================================================
print("\n[2/8] Creating ROC Curves...")

plt.figure(figsize=(12, 8))

for model_name, model_results in results.items():
    fpr, tpr, _ = roc_curve(y_test, model_results['y_proba'])
    roc_auc = model_results['auc_roc']
    
    plt.plot(fpr, tpr, linewidth=2, 
             label=f'{model_name} (AUC = {roc_auc:.4f})')

plt.plot([0, 1], [0, 1], 'k--', linewidth=2, label='Random Classifier')
plt.xlim([0.0, 1.0])
plt.ylim([0.0, 1.05])
plt.xlabel('False Positive Rate', fontsize=12, fontweight='bold')
plt.ylabel('True Positive Rate', fontsize=12, fontweight='bold')
plt.title('ROC Curves - Model Comparison', fontsize=14, fontweight='bold')
plt.legend(loc="lower right", fontsize=10)
plt.grid(True, alpha=0.3)

plt.savefig(os.path.join(RESULTS_DIR, '2_roc_curves.png'), dpi=300, bbox_inches='tight')
print(f"✓ Saved: {os.path.join(RESULTS_DIR, '2_roc_curves.png')}")
plt.close()

# ============================================================================
# 3. PRECISION-RECALL CURVES
# ============================================================================
print("\n[3/8] Creating Precision-Recall Curves...")

plt.figure(figsize=(12, 8))

for model_name, model_results in results.items():
    precision, recall, _ = precision_recall_curve(y_test, model_results['y_proba'])
    
    plt.plot(recall, precision, linewidth=2, 
             label=f'{model_name} (AUC = {model_results["auc_roc"]:.4f})')

plt.xlim([0.0, 1.0])
plt.ylim([0.0, 1.05])
plt.xlabel('Recall', fontsize=12, fontweight='bold')
plt.ylabel('Precision', fontsize=12, fontweight='bold')
plt.title('Precision-Recall Curves - Model Comparison', fontsize=14, fontweight='bold')
plt.legend(loc="lower left", fontsize=10)
plt.grid(True, alpha=0.3)

plt.savefig(os.path.join(RESULTS_DIR, '3_precision_recall_curves.png'), dpi=300, bbox_inches='tight')
print(f"✓ Saved: {os.path.join(RESULTS_DIR, '3_precision_recall_curves.png')}")
plt.close()

# ============================================================================
# 4. FEATURE IMPORTANCE (for tree-based models)
# ============================================================================
print("\n[4/8] Creating Feature Importance Plot...")

if hasattr(best_model, 'feature_importances_'):
    importances = best_model.feature_importances_
    indices = np.argsort(importances)[::-1][:20]  # Top 20 features
    
    plt.figure(figsize=(12, 10))
    plt.title(f'Top 20 Feature Importances - {best_model_name}', 
              fontsize=14, fontweight='bold')
    plt.barh(range(20), importances[indices], color='steelblue', alpha=0.8)
    plt.yticks(range(20), [feature_names[i] for i in indices])
    plt.xlabel('Importance Score', fontsize=12, fontweight='bold')
    plt.ylabel('Features', fontsize=12, fontweight='bold')
    plt.gca().invert_yaxis()
    plt.grid(True, alpha=0.3, axis='x')
    
    plt.tight_layout()
    plt.savefig(os.path.join(RESULTS_DIR, '4_feature_importance.png'), dpi=300, bbox_inches='tight')
    print(f"✓ Saved: {os.path.join(RESULTS_DIR, '4_feature_importance.png')}")
    plt.close()
    
    # Save feature importance to CSV
    importance_df = pd.DataFrame({
        'feature': feature_names,
        'importance': importances
    }).sort_values('importance', ascending=False)
    importance_df.to_csv(os.path.join(RESULTS_DIR, 'feature_importance.csv'), index=False)
    print(f"✓ Saved: {os.path.join(RESULTS_DIR, 'feature_importance.csv')}")
else:
    print("⚠ Feature importance not available for this model type")

# ============================================================================
# 5. MODEL COMPARISON BAR CHART
# ============================================================================
print("\n[5/8] Creating Model Comparison Chart...")

comparison_df = pd.DataFrame({
    'Model': list(results.keys()),
    'Accuracy': [results[m]['accuracy'] for m in results.keys()],
    'F1-Score': [results[m]['f1'] for m in results.keys()],
    'AUC-ROC': [results[m]['auc_roc'] for m in results.keys()]
})

fig, axes = plt.subplots(1, 3, figsize=(18, 6))
fig.suptitle('Model Performance Comparison', fontsize=16, fontweight='bold')

metrics = ['Accuracy', 'F1-Score', 'AUC-ROC']
colors = ['steelblue', 'coral', 'mediumseagreen']

for idx, (metric, color) in enumerate(zip(metrics, colors)):
    ax = axes[idx]
    bars = ax.bar(comparison_df['Model'], comparison_df[metric], 
                   color=color, alpha=0.7, edgecolor='black')
    
    # Add value labels on bars
    for bar in bars:
        height = bar.get_height()
        ax.text(bar.get_x() + bar.get_width()/2., height,
                f'{height:.3f}',
                ha='center', va='bottom', fontweight='bold')
    
    ax.set_ylabel(metric, fontsize=12, fontweight='bold')
    ax.set_xlabel('Model', fontsize=12, fontweight='bold')
    ax.set_title(metric, fontsize=12, fontweight='bold')
    ax.set_ylim([0, 1.1])
    ax.grid(True, alpha=0.3, axis='y')
    plt.setp(ax.xaxis.get_majorticklabels(), rotation=45, ha='right')

plt.tight_layout()
plt.savefig(os.path.join(RESULTS_DIR, '5_model_comparison.png'), dpi=300, bbox_inches='tight')
print(f"✓ Saved: {os.path.join(RESULTS_DIR, '5_model_comparison.png')}")
plt.close()

# ============================================================================
# 6. CLASS DISTRIBUTION
# ============================================================================
print("\n[6/8] Creating Class Distribution Plot...")

fig, axes = plt.subplots(1, 2, figsize=(14, 6))
fig.suptitle('Class Distribution Analysis', fontsize=16, fontweight='bold')

# Actual distribution
ax1 = axes[0]
class_counts = pd.Series(y_test).value_counts()
colors_pie = ['#66b3ff', '#ff9999']
ax1.pie(class_counts, labels=['Churned', 'Active'], autopct='%1.1f%%',
        colors=colors_pie, startangle=90, textprops={'fontsize': 12, 'fontweight': 'bold'})
ax1.set_title('Actual Test Set Distribution', fontsize=12, fontweight='bold')

# Predicted distribution (best model)
ax2 = axes[1]
pred_counts = pd.Series(results[best_model_name]['y_pred']).value_counts()
ax2.pie(pred_counts, labels=['Churned', 'Active'], autopct='%1.1f%%',
        colors=colors_pie, startangle=90, textprops={'fontsize': 12, 'fontweight': 'bold'})
ax2.set_title(f'Predicted Distribution ({best_model_name})', fontsize=12, fontweight='bold')

plt.tight_layout()
plt.savefig(os.path.join(RESULTS_DIR, '6_class_distribution.png'), dpi=300, bbox_inches='tight')
print(f"✓ Saved: {os.path.join(RESULTS_DIR, '6_class_distribution.png')}")
plt.close()

# ============================================================================
# 7. PREDICTION PROBABILITY DISTRIBUTION
# ============================================================================
print("\n[7/8] Creating Probability Distribution Plot...")

plt.figure(figsize=(12, 6))

for class_label, class_name, color in [(0, 'Active', 'blue'), (1, 'Churned', 'red')]:
    mask = y_test == class_label
    probas = results[best_model_name]['y_proba'][mask]
    
    plt.hist(probas, bins=50, alpha=0.6, label=f'True {class_name}', 
             color=color, edgecolor='black')

plt.axvline(x=0.5, color='black', linestyle='--', linewidth=2, 
            label='Decision Threshold (0.5)')
plt.xlabel('Predicted Churn Probability', fontsize=12, fontweight='bold')
plt.ylabel('Frequency', fontsize=12, fontweight='bold')
plt.title(f'Prediction Probability Distribution - {best_model_name}', 
          fontsize=14, fontweight='bold')
plt.legend(fontsize=10)
plt.grid(True, alpha=0.3)

plt.tight_layout()
plt.savefig(os.path.join(RESULTS_DIR, '7_probability_distribution.png'), dpi=300, bbox_inches='tight')
print(f"✓ Saved: {os.path.join(RESULTS_DIR, '7_probability_distribution.png')}")
plt.close()

# ============================================================================
# 8. DETAILED METRICS REPORT
# ============================================================================
print("\n[8/8] Creating Detailed Metrics Report...")

report_lines = []
report_lines.append("="*80)
report_lines.append("COMPREHENSIVE MODEL EVALUATION REPORT")
report_lines.append("="*80)
report_lines.append(f"\nGenerated: {pd.Timestamp.now()}")
report_lines.append(f"Best Model: {best_model_name}")
report_lines.append(f"Total Features: {len(feature_names)}")
report_lines.append(f"Test Samples: {len(y_test)}")

report_lines.append("\n" + "="*80)
report_lines.append("MODEL COMPARISON")
report_lines.append("="*80)
report_lines.append(comparison_df.to_string(index=False))

report_lines.append("\n" + "="*80)
report_lines.append(f"DETAILED CLASSIFICATION REPORT - {best_model_name}")
report_lines.append("="*80)
report_lines.append(classification_report(y_test, results[best_model_name]['y_pred'],
                                         target_names=['Active', 'Churned']))

report_lines.append("\n" + "="*80)
report_lines.append("CONFUSION MATRIX")
report_lines.append("="*80)
cm = confusion_matrix(y_test, results[best_model_name]['y_pred'])
report_lines.append(f"\n                Predicted")
report_lines.append(f"              Active  Churned")
report_lines.append(f"Actual Active    {cm[0][0]:5d}    {cm[0][1]:5d}")
report_lines.append(f"      Churned    {cm[1][0]:5d}    {cm[1][1]:5d}")

report_lines.append("\n" + "="*80)
report_lines.append("CLASS DISTRIBUTION")
report_lines.append("="*80)
report_lines.append(f"\nTest Set:")
report_lines.append(f"  Active:  {(y_test==0).sum():5d} ({(y_test==0).mean()*100:5.2f}%)")
report_lines.append(f"  Churned: {(y_test==1).sum():5d} ({(y_test==1).mean()*100:5.2f}%)")

if hasattr(best_model, 'feature_importances_'):
    report_lines.append("\n" + "="*80)
    report_lines.append("TOP 20 FEATURE IMPORTANCES")
    report_lines.append("="*80)
    importance_df_top = importance_df.head(20)
    report_lines.append(importance_df_top.to_string(index=False))

report_lines.append("\n" + "="*80)
report_lines.append("FEATURE LIST")
report_lines.append("="*80)
for idx, feature in enumerate(feature_names, 1):
    report_lines.append(f"{idx:3d}. {feature}")

report_lines.append("\n" + "="*80)
report_lines.append("END OF REPORT")
report_lines.append("="*80)

# Save report
report_path = os.path.join(RESULTS_DIR, 'comprehensive_metrics_report.txt')
with open(report_path, 'w') as f:
    f.write('\n'.join(report_lines))

print(f"✓ Saved: {report_path}")

# Also print to console
print("\n" + "\n".join(report_lines))

print("\n" + "="*80)
print("VISUALIZATION GENERATION COMPLETE")
print("="*80)
print(f"\nAll files saved to: {RESULTS_DIR}")
print("\nGenerated files:")
print("  1. 1_confusion_matrices.png")
print("  2. 2_roc_curves.png")
print("  3. 3_precision_recall_curves.png")
print("  4. 4_feature_importance.png")
print("  5. 5_model_comparison.png")
print("  6. 6_class_distribution.png")
print("  7. 7_probability_distribution.png")
print("  8. comprehensive_metrics_report.txt")
print("  9. feature_importance.csv")
print("="*80)
