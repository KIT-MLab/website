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

w1 = float(input())
w2 = float(input())
b = float(input())
w = np.array([w1, w2])
pred = predict(X, w, b)
error = pred - y
print(np.round(grad_w(X, error), 2))
print(round(grad_b(error), 2))
print(round(np.mean(2 * error * x1), 2))
