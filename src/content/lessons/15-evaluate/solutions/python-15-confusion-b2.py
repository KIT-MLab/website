import numpy as np

n = int(input())
pred = []
answer = []
for i in range(n):
    pred.append(int(input()))
    answer.append(int(input()))
pred = np.array(pred)
answer = np.array(answer)

print(((pred == 1) & (answer == 1)) * 1)
print(np.sum((pred == 1) & (answer == 1)))
