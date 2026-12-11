import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

z = float(input())
print(round(sigmoid(z), 3))
