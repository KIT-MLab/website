import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0])
scores = np.array([45, 52, 65, 70, 82])

rng = np.random.default_rng(3)
idx = rng.permutation(5)
train_idx = idx[:4]
test_idx = idx[4:]

train_hours = hours[train_idx]
train_scores = scores[train_idx]
test_hours = hours[test_idx]
test_scores = scores[test_idx]

a = float(input())
b = float(input())
train_pred = a * train_hours + b
test_pred = a * test_hours + b
train_loss = np.mean((train_pred - train_scores) ** 2)
test_loss = np.mean((test_pred - test_scores) ** 2)
print(round(train_loss, 2))
print(round(test_loss, 2))
