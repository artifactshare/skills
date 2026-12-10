block = bytearray(500 * 1024 * 1024)
for i in range(0, len(block), 4096):
    block[i] = 1
print("allocated", len(block) // (1024 * 1024), "MB")
