import numpy as np

hours = np.array([2.0, 3.0, 5.0, 6.0, 8.0, 9.0, 6.0, 6.5, 8.5, 5.5, 7.0, 8.0, 2.5, 0.5, 3.0, 3.0, 8.0, 8.5, 0.5, 4.5, 7.5, 1.5, 7.5, 1.5, 4.5, 7.5, 3.0, 3.5, 3.0, 6.5])
commute = np.array([20, 20, 75, 50, 60, 60, 70, 10, 50, 20, 40, 85, 55, 15, 55, 20, 70, 90, 90, 60, 80, 40, 20, 50, 45, 65, 90, 30, 80, 20])

hours_z = (hours - hours.mean()) / hours.std()
commute_z = (commute - commute.mean()) / commute.std()
print(round(hours_z.mean(), 2), round(hours_z.std(), 2))
print(round(commute_z.mean(), 2), round(commute_z.std(), 2))

new_hours = float(input())
new_commute = float(input())
print(round((new_hours - hours.mean()) / hours.std(), 2), round((new_commute - commute.mean()) / commute.std(), 2))
