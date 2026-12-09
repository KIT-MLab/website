def accuracy(ages, survived, threshold):
    hits = 0
    for i in range(len(ages)):
        if ages[i] < threshold:
            pred = 1
        else:
            pred = 0
        if pred == survived[i]:
            hits = hits + 1
    return hits / len(ages)


def learn(ages, survived):
    best = 0
    for threshold in range(1, 81):
        if accuracy(ages, survived, threshold) > accuracy(ages, survived, best):
            best = threshold
    return best
