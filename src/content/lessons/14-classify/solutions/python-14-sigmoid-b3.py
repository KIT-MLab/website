import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

z = []
for i in range(5):
    z.append(float(input()))
z = np.array(z)
print(np.round(sigmoid(z), 3))
