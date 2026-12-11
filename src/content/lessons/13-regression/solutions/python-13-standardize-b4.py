import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0, 9.0, 6.0, 6.5, 8.5, 5.5, 7.0, 8.0, 2.5, 0.5, 3.0, 3.0, 8.0, 8.5, 0.5, 4.5, 7.5, 1.5, 7.5, 1.5, 4.5, 7.5, 3.0, 3.5, 3.0, 6.5])
commute = np.array([20, 20, 75, 50, 60, 60, 70, 10, 50, 20, 40, 85, 55, 15, 55, 20, 70, 90, 90, 60, 80, 40, 20, 50, 45, 65, 90, 30, 80, 20])
scores = np.array([45, 52, 65, 70, 82, 84, 63, 70, 85, 68, 70, 80, 44, 39, 62, 52, 85, 91, 33, 66, 80, 39, 77, 39, 72, 73, 52, 50, 49, 77])

X_raw = np.array([hours, commute]).T
hours_z = (hours - hours.mean()) / hours.std()
commute_z = (commute - commute.mean()) / commute.std()
X_std = np.array([hours_z, commute_z]).T

def grad_w(X, error):
    return X.T @ error * 2 / len(error)

w1 = float(input())
w2 = float(input())
b = float(input())
w = np.array([w1, w2])

pred = X_raw @ w + b
error = pred - scores
print(np.round(grad_w(X_raw, error), 1))

pred = X_std @ w + b
error = pred - scores
print(np.round(grad_w(X_std, error), 1))
