import os
import sys

name = sys.argv[1] if len(sys.argv) > 1 else "world"
os.makedirs("out", exist_ok=True)
with open("out/hello.txt", "w") as f:
    f.write(f"hello, {name}\n")
print(f"wrote out/hello.txt for {name}")
