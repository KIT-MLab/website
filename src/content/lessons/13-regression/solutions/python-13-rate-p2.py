def f(x):
    return (x - 3) ** 2 + 1

lr = float(input())
x = 0
h = 0.0001
for i in range(8):
    slope = (f(x + h) - f(x)) / h
    x = x - lr * slope
    print(round(x, 2))
