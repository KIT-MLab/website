import numpy as np

x_train = np.array([0.0, 1.0, 2.0])
y_train = np.array([1.0, 4.0, 4.0])
x_test = np.array([3.0])
y_test = np.array([5.0])

degree = int(input())
coef = np.polyfit(x_train, y_train, degree)
pred_train = np.polyval(coef, x_train)
pred_test = np.polyval(coef, x_test)
train_loss = np.mean((pred_train - y_train) ** 2)
test_loss = np.mean((pred_test - y_test) ** 2)
print(np.round(coef, 2))
print(round(train_loss, 2), round(test_loss, 2))
