import numpy as np

n = int(input())
pred = []
answer = []
for i in range(n):
    pred.append(int(input()))
    answer.append(int(input()))
pred = np.array(pred)
answer = np.array(answer)

tp = np.sum((pred == 1) & (answer == 1))
fn = np.sum((pred == 0) & (answer == 1))
fp = np.sum((pred == 1) & (answer == 0))
tn = np.sum((pred == 0) & (answer == 0))

print(tp, fn, fp, tn)
