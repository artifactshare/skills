import os
import sys
from pathlib import Path

name = sys.argv[1] if len(sys.argv) > 1 else "world"
template = (Path(__file__).parent.parent / "assets" / "greeting.txt").read_text()
os.makedirs("out", exist_ok=True)
with open("out/hello.txt", "w") as f:
    f.write(template.format(name=name))
print(f"wrote out/hello.txt for {name}")
