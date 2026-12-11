import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0])
sleep = np.array([6.5, 7.0, 6.0, 6.5, 7.0])
passed = np.array([0, 0, 1, 1, 1])
X = np.array([hours, sleep]).T

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def prob(X, w, b):
    return sigmoid(X @ w + b)

def loss(w, b):
    p = prob(X, w, b)
    return np.mean(-(passed * np.log(p) + (1 - passed) * np.log(1 - p)))

def grad_w(X, error):
    return X.T @ error / len(error)

def grad_b(error):
    return np.mean(error)

steps = int(input())
w = np.array([0.0, 0.0])
b = 0.0
print(round(loss(w, b), 3))
for i in range(steps):
    p = prob(X, w, b)
    error = p - passed
    w = w - 0.01 * grad_w(X, error)
    b = b - 0.01 * grad_b(error)
print(round(loss(w, b), 3))
