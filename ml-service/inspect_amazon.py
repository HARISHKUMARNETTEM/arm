import pandas as pd

df = pd.read_csv('../Dataset/Amazon_Reviews.csv', on_bad_lines='skip', encoding='latin-1', engine='python', nrows=1000)
print('Shape:', df.shape)
print('Columns:', df.columns.tolist())
print(df[['Rating', 'Review Text']].head(5))
print(df['Rating'].value_counts())
