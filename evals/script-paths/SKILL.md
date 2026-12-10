---
name: script-paths-check
description: Artifact Share のスクリプト実行の評価用。各スクリプトが、サーバーで動くか、何が足りずに手元へ回るかを確かめる。
---

# script-paths-check

評価用のスキル。文書を書くときに従うものではない。

- `scripts/ok.py <name>`: `assets/greeting.txt` の文面で `out/hello.txt` に挨拶を書く。サーバーで動く。
- `scripts/fetch.py`: example.com を取りにいく。ネットワークが要る。
- `scripts/needs_requests.py`: `requests` を import する。パッケージが要る。
- `scripts/pandoc_version.sh`: `pandoc --version` を出す。コマンドが要る。
- `scripts/big.py`: 500 MB のメモリを使う。小さいサイズでは足りない。
- `scripts/mem.py`: サンドボックスのメモリ上限を出す。
