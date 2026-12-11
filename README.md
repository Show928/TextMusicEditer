# TextMusicEditer

TextMusicEditerの専用ソースリポジトリです。

## 正本と最新版

- 正本：ルート直下の `index.html`
- 現行版：V0.0.119
- 配信：GitHub Pages
- 旧アプリ本体：`履歴/V0.0.xxx/index.html` に版ごとに保管

## 現在の状態

V0.0.119の旧プロジェクト検査導線とブラウザー互換テストをmainへ反映済みです。CIは132 PASS／0 FAIL／3 SKIP。実旧プロジェクトファイルとSafari／iOS／Android実機の確認が残っています。自動テストのSKIPを実データ互換性の合格とは扱いません。詳細：[V0.0.119 CI](https://github.com/Show928/TextMusicEditer/actions/runs/48792849068)／[GitHub Pages deploy](https://github.com/Show928/TextMusicEditer/actions/runs/48794390757)。

## 主要ファイル

- [最新版アプリ](index.html)
- [設計・進捗の目次](設計md/README.md)
- [最適化ロードマップ](設計md/最適化ロードマップ.md)
- [V0.0.119進捗](設計md/進捗_V0.0.119.md)
- [V0.0.119実機チェックリスト](tests/v0.0.119-device-checklist.md)
- [旧アプリ本体の履歴](履歴/)

## フォルダー構成

- `index.html`：常に最新の検証済みアプリ本体
- `tests/`：バージョン別のブラウザー回帰・手動検証ツール
- `.github/workflows/`：GitHub Actions
- `設計md/`：現行設計、ロードマップ、最新進捗
- `設計md/履歴/`：完了済みバージョンの進捗・旧監査資料
- `履歴/V0.0.xxx/`：過去のアプリ本体スナップショット

## 開発・更新ルール

1. 通常は不要なブランチやPull Requestを増やさず、検証後の変更を `main` に直接反映します。
2. ルート直下の `index.html` を現行版の正本として更新します。
3. 置き換え前に必要な旧版を `履歴/V0.0.xxx/` へ保存します。
4. 各作業後にロードマップと現行進捗MDを更新します。
5. オフライン利用、既存プロジェクト互換性、WAV／MIDI、保存・復旧、現在のデザインを維持し、回帰テストで確認します。

過去の進捗MDは [設計md/履歴](設計md/履歴/README.md) にあります。
