# 設計資料

設計、最適化、現行の進捗、過去の履歴、検証手順を分類して管理します。

## 現行の設計・進捗

- [軽量化・効率化ロードマップ](最適化ロードマップ.md)
- [基本デザイン調整（現在の作業方針）](基本デザイン調整.md)
- [V0.0.119 検証記録](進捗_V0.0.119.md)
- [Phase 15 動画編集由来コード依存調査](Phase15_動画編集由来コード依存調査.md)
- [GitHub同期・更新ルール](GitHub同期メモ.md)

## アーカイブ

完了済みのバージョン別進捗と旧ファイルサイズ監査は [履歴/README](履歴/README.md) にまとめています。

## テスト入口

- [V0.0.117 旧プロジェクト回帰ページ](../tests/v0.0.117-regression.html)
- [V0.0.118 保存・Music Studio回帰ページ](../tests/v0.0.118-regression.html)
- [V0.0.119 実旧プロジェクト・端末互換ページ](../tests/v0.0.119-compatibility.html)
- [V0.0.119 Playwright runner](../tests/v0.0.119-compatibility.mjs)
- [V0.0.119 LAN用テストサーバー](../tests/v0.0.119-serve.mjs)
- [V0.0.119 Safari／iOS／Android実機チェックリスト](../tests/v0.0.119-device-checklist.md)

## CI

- [V0.0.117 Multi-Viewport Browser Regression](../.github/workflows/v0.0.117-browser-regression.yml)
- [V0.0.118 Storage and Music Studio Browser Regression](../.github/workflows/v0.0.118-browser-regression.yml)
- [V0.0.119 Real Project and Device Compatibility](../.github/workflows/v0.0.119-compatibility.yml)

## 管理方針

- ルート直下の `index.html` を最新版の正本とする。
- 設計・現行進捗はこのフォルダー直下に置き、完了済みの進捗記録は `履歴/` に移して保存する。
- 過去のアプリ本体はリポジトリ直下の `履歴/V0.0.xxx/` で管理する。
- Markdownは削除せず、歴史的な結果・制約を保持する。
