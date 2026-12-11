import numpy as np

c = np.array([float(input()), float(input()), float(input())])
x = float(input())
print(round(np.polyval(c, x), 2))
print(round(c[0] * x ** 2, 2), round(c[1] * x, 2), round(c[2], 2))
