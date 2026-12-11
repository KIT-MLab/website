import numpy as np

p1 = float(input())
y1 = int(input())
p2 = float(input())
y2 = int(input())
p = np.array([p1, p2])
y = np.array([y1, y2])
print(np.round(-(y * np.log(p) + (1 - y) * np.log(1 - p)), 3))
