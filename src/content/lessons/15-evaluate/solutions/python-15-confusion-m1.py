import numpy as np

passed = np.array([1, 1, 1, 0, 0, 0, 0, 0])
pred_a = np.array([1, 0, 0, 0, 0, 0, 0, 1])
pred_b = np.array([1, 1, 1, 1, 1, 0, 0, 0])

def show_counts(pred, passed):
    tp = np.sum((pred == 1) & (passed == 1))
    fn = np.sum((pred == 0) & (passed == 1))
    fp = np.sum((pred == 1) & (passed == 0))
    tn = np.sum((pred == 0) & (passed == 0))
    print(tp, fn, fp, tn)

print((pred_a == passed).mean())
show_counts(pred_a, passed)
print((pred_b == passed).mean())
show_counts(pred_b, passed)
