import numpy as np

x1 = np.array([1, 2, 3])
x2 = np.array([2, 1, 0])
X = np.array([x1, x2]).T
w1 = float(input())
w2 = float(input())
w = np.array([w1, w2])
print(X[0] * w)
print(np.sum(X[0] * w))
print(X[0] @ w)
