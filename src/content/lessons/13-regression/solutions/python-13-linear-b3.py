import numpy as np

x = np.array([1.0, 2.0])
y = np.array([3.0, 5.0])
a = float(input())
b = float(input())

pred = a * x + b
error = pred - y
ga = np.mean(2 * error * x)
gb = np.mean(2 * error)
print(ga)
print(gb)
