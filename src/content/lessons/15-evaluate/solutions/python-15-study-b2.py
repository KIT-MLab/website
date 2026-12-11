import numpy as np

h1 = float(input())
h2 = float(input())
h3 = float(input())
t1 = float(input())
t2 = float(input())
train_hours = np.array([h1, h2, h3])
test_hours = np.array([t1, t2])

h_mean = train_hours.mean()
h_std = train_hours.std()
print(round(h_mean, 2), round(h_std, 2))
print(np.round((test_hours - h_mean) / h_std, 2))
