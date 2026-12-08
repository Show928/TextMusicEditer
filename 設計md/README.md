# 設計資料

TextMusicEditerの設計、最適化、変更履歴、検証結果はこのフォルダーに集約する。

- [軽量化・効率化ロードマップ](最適化ロードマップ.md)
- [Phase 15 動画編集由来コード依存調査](Phase15_動画編集由来コード依存調査.md)
- [V0.0.106 最適化進捗](進捗_V0.0.106.md)
- [V0.0.107 システムフォントスタック移行](進捗_V0.0.107.md)
- [V0.0.108 Windows / Android フォント優先順位](進捗_V0.0.108.md)
- [V0.0.109 旧エディターイベント層の分離](進捗_V0.0.109.md)
- [V0.0.110 旧編集UIのDOM/CSS整理](進捗_V0.0.110.md)
- [V0.0.111 旧タイムライン状態保存タイマーの除去](進捗_V0.0.111.md)
- [V0.0.112 旧編集用モーダルDOMの整理](進捗_V0.0.112.md)
- [V0.0.113 旧JSON／素材ピッカーUIの切り離し](進捗_V0.0.113.md)
- [V0.0.114 旧タイムライン・メディア資源寿命の整理](進捗_V0.0.114.md)
- [V0.0.115 旧プロジェクトデータ／タイムライン履歴の互換整理](進捗_V0.0.115.md)
- [V0.0.116 旧プロジェクトのブラウザー回帰試験基盤](進捗_V0.0.116.md)
- [V0.0.117 実素材Blob・旧形式・マルチビューポート回帰](進捗_V0.0.117.md)
- [V0.0.106 ファイルサイズ監査](ファイルサイズ監査_V0.0.106.md)
- [GitHub同期・更新ルール](GitHub同期メモ.md)

ブラウザー回帰ランナー：[tests/v0.0.117-regression.html](../tests/v0.0.117-regression.html)

Playwright／Chromiumランナー：[tests/v0.0.117-regression.mjs](../tests/v0.0.117-regression.mjs)

GitHub Actions：[V0.0.117 Multi-Viewport Browser Regression](../.github/workflows/v0.0.117-browser-regression.yml)

運用ルール：アプリ本体はリポジトリ直下のindex.htmlを正本とし、Markdown文書はすべてこのフォルダー内に置く。
