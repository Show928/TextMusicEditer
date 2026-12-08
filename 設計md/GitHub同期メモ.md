# GitHub同期メモ

## コード同期：完了
- Repository：Show928/TextMusicEditer
- Branch：main
- 最新アプリ本体：ルート直下のindex.html
- 最新版：V0.0.108
- 設計md/へ設計、ロードマップ、進捗、監査文書を集約。

## 運用ルール
1. 最新の検証済みアプリ本体は必ずindex.htmlへ反映する。
2. 設計・ロードマップ・進捗・監査などのMarkdownはすべて設計md/に保存する。
3. 変更後はGitHubへコミットし、main/index.htmlがローカル版と一致することを確認する。
4. 単一HTML・オフライン利用要件を維持し、外部CDNや外部フォント依存を不用意に追加しない。

## 直近の同期
- V0.0.108：Windows / Android向けシステムフォント優先順位の調整。MS Gothicを最低順位に配置。
- Commit：7617ff7855cfea14783f33a77ff717598fcb375f
- index.html Blob SHA：a411714eec7f51f39ef28c5d944b6fc0f81049c2
- V0.0.107：埋め込みフォント削除、システムフォントスタック導入。
