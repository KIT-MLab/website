import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0, 9.0, 6.0, 6.5, 8.5, 5.5, 7.0, 8.0, 2.5, 0.5, 3.0, 3.0, 8.0, 8.5, 0.5, 4.5, 7.5, 1.5, 7.5, 1.5, 4.5, 7.5, 3.0, 3.5, 3.0, 6.5])
sleep = np.array([6.5, 7.0, 6.0, 6.5, 7.0, 5.5, 8.5, 6.5, 6.5, 6.5, 7.0, 6.5, 6.5, 8.5, 8.0, 8.0, 7.5, 7.0, 6.0, 8.5, 6.5, 5.0, 8.0, 5.0, 8.0, 7.0, 5.0, 4.5, 6.5, 4.5])
scores = np.array([45, 52, 65, 70, 82, 84, 63, 70, 85, 68, 70, 80, 44, 39, 62, 52, 85, 91, 33, 66, 80, 39, 77, 39, 72, 73, 52, 50, 49, 77])
X = np.array([hours, sleep]).T

def predict(X, w, b):
    return X @ w + b

def grad_w(X, error):
    return X.T @ error * 2 / len(error)

def grad_b(error):
    return np.mean(2 * error)

steps = int(input())
w = np.array([0.0, 0.0])
b = 0.0
for i in range(steps):
    pred = predict(X, w, b)
    error = pred - scores
    w = w - 0.01 * grad_w(X, error)
    b = b - 0.01 * grad_b(error)

pred = predict(X, w, b)
print(np.round(w, 2))
print(round(b, 2))
print(round(np.mean((pred - scores) ** 2), 1))
