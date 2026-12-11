def f(x):
    return (x - 3) ** 2 + 1

start = float(input())
h = 0.0001
for lr in [0.05, 0.3, 1.05]:
    x = start
    slope = (f(x + h) - f(x)) / h
    x = x - lr * slope
    print(lr, round(x, 2))
