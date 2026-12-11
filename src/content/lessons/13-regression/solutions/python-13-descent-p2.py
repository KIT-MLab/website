def f(x):
    return (x - 3) ** 2 + 1

x = float(input())
h = 0.0001
slope = (f(x + h) - f(x)) / h
x = x - 0.3 * slope
print(round(slope, 4), round(x, 4))
