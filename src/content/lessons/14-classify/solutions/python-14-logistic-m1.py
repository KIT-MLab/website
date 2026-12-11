import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0])
sleep = np.array([6.5, 7.0, 6.0, 6.5, 7.0])
passed = np.array([0, 0, 1, 1, 1])
X = np.array([hours, sleep]).T

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

w = np.array([0.0, 0.0])
b = 0.0
lr = 0.5
p = sigmoid(X @ w + b)
error = p - passed
w = w - lr * (X.T @ error / len(error))
b = b - lr * np.mean(error)
print(np.round(w, 2))
print(round(b, 2))
