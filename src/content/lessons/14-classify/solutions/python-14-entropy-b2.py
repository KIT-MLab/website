import numpy as np

def loss_one(p, y):
    if y == 1:
        return -np.log(p)
    else:
        return -np.log(1 - p)

p = float(input())
y = int(input())
print(round(loss_one(p, y), 3))
