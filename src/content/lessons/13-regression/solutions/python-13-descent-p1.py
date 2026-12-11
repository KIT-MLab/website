def f(x):
    return (x - 3) ** 2 + 1

x = float(input())
h = 0.1
slope = (f(x + h) - f(x)) / h
print(round(f(x), 4), round(f(x + h), 4), round(slope, 4))
