import numpy as np

x1 = np.array([1, 2, 3])
x2 = np.array([2, 1, 0])
y = np.array([3, 3, 6])
X = np.array([x1, x2]).T

def predict(X, w, b):
    return X @ w + b

def grad_w(X, error):
    return X.T @ error * 2 / len(error)

def grad_b(error):
    return np.mean(2 * error)

lr = float(input())
w = np.array([0.0, 0.0])
b = 0.0
pred = predict(X, w, b)
error = pred - y
w = w - lr * grad_w(X, error)
b = b - lr * grad_b(error)
pred = predict(X, w, b)
print(np.round(w, 2))
print(round(b, 2))
print(round(np.mean((pred - y) ** 2), 2))
