import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0, 9.0, 6.0, 6.5, 8.5, 5.5, 7.0, 8.0, 2.5, 0.5, 3.0, 3.0, 8.0, 8.5, 0.5, 4.5, 7.5, 1.5, 7.5, 1.5, 4.5, 7.5, 3.0, 3.5, 3.0, 6.5])
sleep = np.array([6.5, 7.0, 6.0, 6.5, 7.0, 5.5, 8.5, 6.5, 6.5, 6.5, 7.0, 6.5, 6.5, 8.5, 8.0, 8.0, 7.5, 7.0, 6.0, 8.5, 6.5, 5.0, 8.0, 5.0, 8.0, 7.0, 5.0, 4.5, 6.5, 4.5])
scores = np.array([45, 52, 65, 70, 82, 84, 63, 70, 85, 68, 70, 80, 44, 39, 62, 52, 85, 91, 33, 66, 80, 39, 77, 39, 72, 73, 52, 50, 49, 77])
passed = (scores >= 60) * 1

rng = np.random.default_rng(0)
idx = rng.permutation(30)
train_idx = idx[:24]
test_idx = idx[24:]

h_mean = hours[train_idx].mean()
h_std = hours[train_idx].std()
s_mean = sleep[train_idx].mean()
s_std = sleep[train_idx].std()

X_train = np.array([(hours[train_idx] - h_mean) / h_std, (sleep[train_idx] - s_mean) / s_std]).T
X_test = np.array([(hours[test_idx] - h_mean) / h_std, (sleep[test_idx] - s_mean) / s_std]).T

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def prob(X, w, b):
    return sigmoid(X @ w + b)

w1 = float(input())
w2 = float(input())
b = float(input())
w = np.array([w1, w2])
p_test = prob(X_test, w, b)
print(np.round(p_test, 2))
print((p_test >= 0.5) * 1)
