import urllib.request

with urllib.request.urlopen("https://example.com", timeout=10) as response:
    print(response.status, len(response.read()))
