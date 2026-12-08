# GitHub同期メモ

## 初回コード同期：完了
- Repository：Show928/TextMusicEditer
- Branch：main
- 最新アプリ本体：ルート直下のindex.html
- 最新版：V0.0.107
- 設計md/へ設計、ロードマップ、進捗、監査文書を集約。

## 運用ルール
1. 最新の検証済みアプリ本体は必ずindex.htmlへ反映する。
2. 設計・ロードマップ・進捗・監査などのMarkdownはすべて設計md/へ保存する。
3. 変更後はGitHubへコミットし、main/index.htmlがローカル版と一致することを確認する。
4. 単一HTML・オフライン利用要件を維持し、外部CDNや外部フォント依存を不用意に追加しない。

## 直近の同期
- V0.0.107：システムフォントスタック移行
- Commit：22c023290abf29433a3b82a94721334d9c2c6589
- index.html Blob SHA：9db1b69cb7a64c92d81e6f03d0117556407ce313
- GitHubから再取得し、ローカル版との一致を確認済み。
