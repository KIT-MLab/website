import numpy as np

n = int(input())
pred = []
answer = []
for i in range(n):
    pred.append(int(input()))
    answer.append(int(input()))
pred = np.array(pred)
answer = np.array(answer)

print((pred == answer) * 1)
print(round((pred == answer).mean(), 2))
