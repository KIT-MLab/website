import numpy as np

v1 = float(input())
v2 = float(input())
v3 = float(input())
v = np.array([v1, v2, v3])
print(v.mean())
print(round(v.std(), 3))
print(np.round((v - v.mean()) / v.std(), 2))
