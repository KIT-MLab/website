import numpy as np

p = []
for i in range(3):
    p.append(float(input()))
p = np.array(p)
print((p >= 0.5) * 1)
