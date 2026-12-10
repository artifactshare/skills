from pathlib import Path

for path in ("/sys/fs/cgroup/memory.max", "/sys/fs/cgroup/memory/memory.limit_in_bytes"):
    limit = Path(path)
    if limit.exists():
        print(path, limit.read_text().strip())
for line in Path("/proc/meminfo").read_text().splitlines()[:2]:
    print(line)
