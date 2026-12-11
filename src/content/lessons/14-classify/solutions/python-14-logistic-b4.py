import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0])
sleep = np.array([6.5, 7.0, 6.0, 6.5, 7.0])
passed = np.array([0, 0, 1, 1, 1])
X = np.array([hours, sleep]).T

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def prob(X, w, b):
    return sigmoid(X @ w + b)

def grad_w(X, error):
    return X.T @ error / len(error)

def grad_b(error):
    return np.mean(error)

w1 = float(input())
w2 = float(input())
b = float(input())
w = np.array([w1, w2])
p = prob(X, w, b)
error = p - passed
print(np.round(grad_w(X, error), 2))
print(round(grad_b(error), 2))
print(round(np.mean(error * hours), 2))
