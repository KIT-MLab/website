import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0])
sleep = np.array([6.5, 7.0, 6.0, 6.5, 7.0])
X = np.array([hours, sleep]).T

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def prob(X, w, b):
    return sigmoid(X @ w + b)

w1 = float(input())
w2 = float(input())
b = float(input())
w = np.array([w1, w2])
print(np.round(prob(X, w, b), 2))
