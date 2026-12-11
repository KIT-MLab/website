import numpy as np

n = int(input())
answer = []
for i in range(n):
    answer.append(int(input()))
answer = np.array(answer)

ones = answer.sum()
zeros = len(answer) - ones
print(ones, zeros)
print(round(max(ones, zeros) / len(answer), 2))
